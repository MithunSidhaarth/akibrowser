/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.akibrowser.android.AkiApp
import app.akibrowser.android.adblock.lateReloadNote
import app.akibrowser.android.adblock.needsLateReload
import app.akibrowser.android.adblock.needsPrivateRefilter
import app.akibrowser.android.data.Spaces
import app.akibrowser.android.widget.AkiWidget
import org.mozilla.geckoview.AllowOrDeny
import org.mozilla.geckoview.ContentBlocking
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSessionSettings
import org.mozilla.geckoview.WebResponse
import android.os.Handler
import android.os.Looper
import java.io.File
import java.io.InputStream
import java.util.Calendar
import java.util.concurrent.Executors

/** One open tab: a Gecko session living in one space's cookie jar. */
class Tab(val id: Long, val space: String, val private: Boolean, session: GeckoSession) {
    /** Replaced with a fresh one if Android stops the page's process. */
    var session by mutableStateOf(session)
    var url by mutableStateOf("")
    var title by mutableStateOf("")
    var progress by mutableIntStateOf(0)
    var canGoBack by mutableStateOf(false)
    var canGoForward by mutableStateOf(false)
    var lastUsed = System.currentTimeMillis()
    /** A restored tab that hasn't loaded yet: its page loads on first switch-to. Null once loaded. */
    var pendingUrl: String? = null
    /** Hosts the tracker shield blocked on the current page, newest last. */
    val blocked = mutableStateListOf<String>()
    val host: String get() = hostOf(url)
}

fun hostOf(url: String): String = runCatching { Uri.parse(url).host?.removePrefix("www.") ?: "" }.getOrDefault("")

private const val NOT_A_WEB_PAGE = "Aki only opens web pages (http and https)"

/** True when [host] is [rule] or one of its subdomains. */
fun hostMatches(host: String, rule: String): Boolean {
    val h = host.lowercase().removePrefix("www.")
    val r = rule.lowercase().trim().removePrefix("www.")
    return r.isNotEmpty() && (h == r || h.endsWith(".$r"))
}

/**
 * Tabs, spaces and the rules that decide where a page opens: self-switching
 * spaces, Focus lock and Peek all hook in here.
 */
class Browser(private val app: AkiApp) {
    private val store get() = app.store
    private var nextId = 1L
    private val main = Handler(Looper.getMainLooper())

    /** Closes a session once the screen has let go of it. */
    private fun closeLater(s: GeckoSession) = main.postDelayed({ runCatching { s.close() } }, 400)

    val tabs = mutableStateListOf<Tab>()
    var current by mutableStateOf<Tab?>(null)
        private set
    /** Link opened from a long-press, shown in the Peek sheet. */
    var peek by mutableStateOf<Peek?>(null)
    /** A short message for the toast line (blocked by Focus, moved to a space...). */
    var toast by mutableStateOf<String?>(null)

    /** A pending "open in another app?" confirmation (B12); null when nothing is waiting. */
    var externalPrompt by mutableStateOf<ExternalPrompt?>(null)

    /** True while a page (a video, usually) is showing full-screen; the UI goes immersive. */
    var fullscreen by mutableStateOf(false)

    /** A web page is asking for a file (an `<input type=file>`); null when none is. */
    var filePick by mutableStateOf<FilePick?>(null)
        private set

    /** One pending file-chooser request from a page, and the Gecko result to resolve. */
    class FilePick(
        val prompt: GeckoSession.PromptDelegate.FilePrompt,
        val result: GeckoResult<GeckoSession.PromptDelegate.PromptResponse>,
    )

    /** A link to another app that Aki will open only after the user says yes. */
    class ExternalPrompt(val uri: String, val scheme: String, val host: String)

    class Peek(val url: String, val space: String, val private: Boolean, val session: GeckoSession) {
        var title by mutableStateOf("")
        var progress by mutableIntStateOf(0)
    }

    fun tabsIn(space: String) = tabs.filter { it.space == space && !it.private }

    // ---------- opening and closing ----------

    /**
     * Opens [url] in a new tab and returns it, or returns null when [url] isn't
     * a web page (see [isLoadable]). Addresses from other apps, the widget,
     * Hand-off and quick tabs all come through here.
     */
    fun open(url: String, space: String = store.currentSpace, private: Boolean = false): Tab? {
        if (!isLoadable(url)) { toast = NOT_A_WEB_PAGE; return null }
        val target = if (!private) ruleSpace(url) ?: space else space
        if (target != store.currentSpace) { store.setSpace(target); AkiWidget.refresh(app) }
        val tab = Tab(nextId++, target, private, newSession(target, private))
        attach(tab)
        tabs.add(tab)
        select(tab)
        // After a cold start the first page waits for uBlock Origin (see ReadyGate).
        // tab.session is read when the load runs: the tab may have been revived or closed by then.
        app.adBlocker.gate.whenOpen { if (tab in tabs) tab.session.loadUri(url) }
        if (target != space && !private) toast = "Opened in $target"
        app.handoff.tabsChanged()
        snapshot()
        return tab
    }

    /** Loads [url] in [tab] (search typed in the page's bar), with the same check and gate as [open]. */
    fun loadHere(tab: Tab, url: String) {
        if (!isLoadable(url)) { toast = NOT_A_WEB_PAGE; return }
        app.adBlocker.gate.whenOpen { if (tab in tabs) tab.session.loadUri(url) }
    }

    /**
     * Decides what happens when a page navigates to a non-web scheme (B12).
     * Returns the answer for `onLoadRequest`: null lets Gecko handle an internal
     * scheme, DENY means Aki dealt with it (loaded a web fallback, asked before
     * leaving, or refused an unsafe link). Aki never silently launches an app.
     */
    private fun handleExternal(uri: String, tab: Tab): GeckoResult<AllowOrDeny>? = when (val link = classifyExternal(uri)) {
        is ExternalLink.Internal -> null
        is ExternalLink.StayInAki -> { loadHere(tab, link.httpsUrl); GeckoResult.fromValue(AllowOrDeny.DENY) }
        is ExternalLink.Confirm -> { externalPrompt = ExternalPrompt(uri, link.scheme, link.host); GeckoResult.fromValue(AllowOrDeny.DENY) }
        // Refuse silently, like a blocked pop-up: the dangerous nav just doesn't happen.
        is ExternalLink.Refuse -> GeckoResult.fromValue(AllowOrDeny.DENY)
    }

    /**
     * Opens [uri] in another app after the user confirmed. The intent is stripped
     * to the minimum so a crafted link can't reach a private Activity or carry a
     * URI grant: no explicit component or selector, only the BROWSABLE category,
     * and plain NEW_TASK flags. A self-targeting intent is dropped. If no app can
     * handle it, a toast says so. (B12 / R2-1 / R3-3.)
     */
    fun launchExternal(uri: String) {
        externalPrompt = null
        val intent = runCatching {
            if (uri.startsWith("intent:", ignoreCase = true)) Intent.parseUri(uri, Intent.URI_INTENT_SCHEME)
            else Intent(Intent.ACTION_VIEW, Uri.parse(uri))
        }.getOrNull() ?: run { toast = "Couldn't open that link"; return }
        if (intent.`package` == app.packageName || intent.component?.packageName == app.packageName) {
            toast = "Couldn't open that link"; return
        }
        intent.component = null
        intent.selector = null
        intent.addCategory(Intent.CATEGORY_BROWSABLE)
        intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
        try {
            app.startActivity(intent)
        } catch (e: ActivityNotFoundException) {
            toast = "No app can open that link"
        } catch (e: RuntimeException) {
            toast = "Couldn't open that link" // e.g. SecurityException from a crafted link
        }
    }

    /** Drops the pending external-app confirmation (the user said no). */
    fun dismissExternal() { externalPrompt = null }

    // ---------- downloads (item 3) ----------

    private val downloadIo = Executors.newSingleThreadExecutor()

    /**
     * Saves a file Gecko handed back instead of rendering (a .pdf, .zip, a
     * download link). The body is streamed on a background thread — downloads can
     * be large — straight into the public Downloads folder on Android 10+ (no
     * permission needed with scoped storage) or, on older phones, into Aki's own
     * external files folder (also permission-free). The name comes from the
     * tested [downloadFileName]. A toast reports the start and the result.
     */
    private fun saveDownload(response: WebResponse) {
        val name = downloadFileName(response.headers["Content-Disposition"], response.uri)
        val mime = response.headers["Content-Type"]?.substringBefore(';')?.trim()?.ifBlank { null }
        val body = response.body ?: run { toast = "Couldn't download $name"; return }
        toast = "Downloading $name…"
        downloadIo.execute {
            val ok = runCatching { writeDownload(name, mime, body) }.getOrDefault(false)
            main.post { toast = if (ok) "Saved $name" else "Couldn't download $name" }
        }
    }

    /** Writes [body] to the Downloads folder (API 29+) or Aki's files (older). Closes [body]. */
    private fun writeDownload(name: String, mime: String?, body: InputStream): Boolean = body.use { input ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, name)
                mime?.let { put(MediaStore.Downloads.MIME_TYPE, it) }
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val resolver = app.contentResolver
            val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
            resolver.openOutputStream(uri)?.use { input.copyTo(it) } ?: return false
            resolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
            true
        } else {
            val dir = app.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: return false
            uniqueFile(dir, name).outputStream().use { input.copyTo(it) }
            true
        }
    }

    /** A File that doesn't exist yet, adding " (1)", " (2)"… before the extension if needed. */
    private fun uniqueFile(dir: File, name: String): File {
        var file = File(dir, name)
        if (!file.exists()) return file
        val dot = name.lastIndexOf('.')
        val base = if (dot > 0) name.substring(0, dot) else name
        val ext = if (dot > 0) name.substring(dot) else ""
        var i = 1
        while (file.exists()) { file = File(dir, "$base ($i)$ext"); i++ }
        return file
    }

    fun select(tab: Tab?) {
        current?.session?.setActive(false)
        current = tab
        if (tab != null) {
            tab.lastUsed = System.currentTimeMillis()
            tab.session.setActive(true)
            // A restored tab loads its page the first time it's opened, not at startup.
            val pending = tab.pendingUrl
            if (pending != null) {
                tab.pendingUrl = null
                app.adBlocker.gate.whenOpen { if (tab in tabs) tab.session.loadUri(pending) }
            }
        }
    }

    fun close(tab: Tab) {
        if (!tabs.remove(tab)) return
        if (current == tab) select(null)
        closeLater(tab.session)
        app.handoff.tabsChanged()
        snapshot()
    }

    fun closeAll(space: String) { tabsIn(space).forEach { close(it) } }

    // ---------- session restore (URL-level) ----------
    // Device-only: these touch GeckoSessions, so they're unverified here.

    /**
     * Saves the open non-private tabs so the next cold start can reopen them.
     * Writes only when the list actually changed, so repeated navigation events
     * (redirects, same-page updates) don't keep hitting disk.
     */
    fun snapshot() {
        val s = SessionSnapshot.encode(tabs.filter { !it.private }.map { TabRef(it.url, it.space) })
        if (s != store.savedTabs) store.setSavedTabs(s)
    }

    /**
     * Rebuilds the tab list from the last run, once, at startup, without loading
     * any page: each tab loads only when the user first switches to it. Private
     * tabs were never saved, so they never come back. ponytail: URL-level only —
     * scroll/form/history is the later GeckoSession.SessionState upgrade, and the
     * empty sessions are created eagerly (lazy session creation if that matters).
     */
    fun restore() {
        try {
            val saved = SessionSnapshot.decode(store.savedTabs)
            if (saved.isEmpty()) return
            // Rebuild the tab list but load nothing: each tab's page loads only
            // when the user first switches to it (select()). This keeps a restore
            // of many tabs from spinning up dozens of live content processes.
            saved.forEach { ref ->
                val tab = Tab(nextId++, ref.space, false, newSession(ref.space, false))
                tab.url = ref.url
                tab.pendingUrl = ref.url
                attach(tab)
                tabs.add(tab)
            }
            app.handoff.tabsChanged()
            // Stay on the home page; nothing is selected, so nothing loads yet.
        } catch (t: Throwable) {
            // A corrupt or hostile saved list must never crash startup into a
            // loop. Clear it and carry on with no restored tabs.
            store.setSavedTabs("")
        }
    }

    /** Leaves the open page and shows the home page; the tab stays open. */
    fun goHome() = select(null)

    fun switchSpace(space: String) {
        if (space == store.currentSpace) return
        store.setSpace(space)
        AkiWidget.refresh(app)
        if (current?.space != space) select(null)
    }

    // ---------- Peek ----------

    fun openPeek(url: String, space: String, private: Boolean) {
        // No toast: long-pressing a mailto: or tel: link shouldn't complain.
        if (!isLoadable(url)) return
        closePeek()
        // B6: a link peeked from a private tab opens in a private session, so it
        // leaves no history, cookies or cache — the same promise as the tab.
        val s = newSession(space, private)
        val p = Peek(url, space, private, s)
        s.progressDelegate = object : GeckoSession.ProgressDelegate {
            override fun onProgressChange(session: GeckoSession, progress: Int) { p.progress = progress }
        }
        s.contentDelegate = object : GeckoSession.ContentDelegate {
            override fun onTitleChange(session: GeckoSession, title: String?) { p.title = title ?: "" }
            override fun onCrash(session: GeckoSession) { if (peek === p) closePeek() }
            override fun onKill(session: GeckoSession) { if (peek === p) closePeek() }
        }
        s.contentBlockingDelegate = blockingDelegate(null)
        // Set before the gate runs the load: an open gate runs it at once,
        // and the check below must already see this Peek.
        peek = p
        app.adBlocker.gate.whenOpen { if (peek === p) s.loadUri(url) }
    }

    /** Keeps the peeked page (no reload) as a normal tab. */
    fun pinPeek() {
        val p = peek ?: return
        peek = null
        val tab = Tab(nextId++, p.space, p.private, p.session)
        tab.url = p.url; tab.title = p.title
        attach(tab)
        tabs.add(tab)
        select(tab)
        app.handoff.tabsChanged()
    }

    fun closePeek() { peek?.session?.let { closeLater(it) }; peek = null }

    // ---------- ad blocker came up late ----------

    /**
     * uBlock Origin came up after the gate had stopped waiting for it, so the
     * open pages loaded without it. Load each one again, once, now filtered.
     * Tabs still loading their first page (no URL yet) are left alone: a
     * reload there would cancel that load, and uBO now filters the rest of it.
     */
    fun reloadUnfiltered() {
        val pages = tabs.filter { it.pendingUrl == null && needsLateReload(it.url) }
        pages.forEach { it.session.reload() }
        val peeked = peek?.takeIf { needsLateReload(it.url) }?.also { it.session.reload() }
        lateReloadNote(pages.size + (if (peeked != null) 1 else 0))?.let { toast = it }
    }

    /**
     * uBlock Origin started in private tabs after a retry. Reload the private
     * pages that loaded unfiltered until now, so the cleared warning is true.
     */
    fun reloadPrivateTabs() {
        tabs.filter { it.pendingUrl == null && needsPrivateRefilter(it.private, it.url) }.forEach { it.session.reload() }
    }

    // ---------- self-switching spaces ----------

    fun ruleSpace(url: String): String? {
        if (!store.autoSpaces) return null
        val h = hostOf(url)
        if (h.isEmpty()) return null
        return store.siteRules.firstOrNull { hostMatches(h, it.host) }?.space
    }

    fun scheduledSpace(now: Calendar = Calendar.getInstance()): String {
        val hour = now.get(Calendar.HOUR_OF_DAY)
        val day = now.get(Calendar.DAY_OF_WEEK)
        val weekday = day != Calendar.SATURDAY && day != Calendar.SUNDAY
        val inHours = if (store.workStart <= store.workEnd) hour in store.workStart until store.workEnd
        else hour >= store.workStart || hour < store.workEnd
        return if (inHours && (weekday || !store.workWeekdaysOnly)) Spaces.WORK else Spaces.HOME
    }

    /**
     * Called when the app comes to the front. Switches space only when the
     * schedule itself has changed (e.g. work hours began), so a space picked
     * by hand stays until the next change.
     */
    fun applySchedule(context: Context) {
        if (!store.autoSpaces) return
        val prefs = context.getSharedPreferences("aki", Context.MODE_PRIVATE)
        val want = scheduledSpace()
        val last = prefs.getString("lastScheduled", null)
        if (want != last) {
            prefs.edit().putString("lastScheduled", want).apply()
            if (last != null && want != store.currentSpace) {
                switchSpace(want)
                toast = "Switched to $want"
            }
        }
    }

    // ---------- Focus lock ----------

    val focusActive: Boolean get() = store.focusEndsAt > System.currentTimeMillis()

    fun isDistracting(url: String): Boolean {
        val h = hostOf(url)
        return h.isNotEmpty() && store.distracting.any { hostMatches(h, it) }
    }

    fun startFocus(minutes: Int) = store.setFocus(System.currentTimeMillis() + minutes * 60_000L, minutes)
    fun stopFocus() = store.setFocus(0L)

    // ---------- sessions ----------

    private fun newSession(space: String, private: Boolean): GeckoSession {
        val settings = GeckoSessionSettings.Builder()
            .contextId(if (private) "aki-private" else Spaces.contextId(space))
            .usePrivateMode(private)
            .useTrackingProtection(true)
            // Phone layouts that fit the screen width, even on tablets.
            .userAgentMode(GeckoSessionSettings.USER_AGENT_MODE_MOBILE)
            .viewportMode(GeckoSessionSettings.VIEWPORT_MODE_MOBILE)
            .build()
        return GeckoSession(settings).also { it.open(app.runtime) }
    }

    private fun blockingDelegate(tab: Tab?) = object : ContentBlocking.Delegate {
        override fun onContentBlocked(session: GeckoSession, event: ContentBlocking.BlockEvent) {
            val h = hostOf(event.uri)
            if (tab != null && h.isNotEmpty() && h !in tab.blocked) tab.blocked.add(h)
            store.addBlocked(1)
        }
    }

    private fun revive(tab: Tab, dead: GeckoSession) {
        if (tab.session !== dead || tab !in tabs) return
        val url = tab.url
        tab.session = newSession(tab.space, tab.private)
        attach(tab)
        if (current == tab) tab.session.setActive(true)
        if (url.startsWith("http")) tab.session.loadUri(url)
        closeLater(dead)
        if (current == tab) toast = "Page reloaded"
    }

    private fun attach(tab: Tab) {
        val s = tab.session
        s.progressDelegate = object : GeckoSession.ProgressDelegate {
            override fun onPageStart(session: GeckoSession, url: String) {
                tab.blocked.clear()
                tab.progress = 5
            }
            override fun onProgressChange(session: GeckoSession, progress: Int) { tab.progress = progress }
            override fun onPageStop(session: GeckoSession, success: Boolean) {
                tab.progress = 100
                if (!tab.private) app.history.retitle(tab.space, tab.url, tab.title)
            }
        }
        s.contentDelegate = object : GeckoSession.ContentDelegate {
            override fun onTitleChange(session: GeckoSession, title: String?) { tab.title = title ?: "" }
            override fun onContextMenu(session: GeckoSession, screenX: Int, screenY: Int, element: GeckoSession.ContentDelegate.ContextElement) {
                val link = element.linkUri
                if (link != null) openPeek(link, tab.space, tab.private)
            }
            override fun onCloseRequest(session: GeckoSession) { close(tab) }
            // Only the current tab drives the window; a background tab leaving
            // full screen must not steal the current page's immersive state.
            override fun onFullScreen(session: GeckoSession, fullScreen: Boolean) {
                if (current == tab) fullscreen = fullScreen
            }
            // Android may stop a page's process to free memory (common on
            // phones with little RAM), or the page may crash. Give the tab a
            // fresh session and reload it instead of leaving it dead.
            override fun onCrash(session: GeckoSession) = revive(tab, session)
            override fun onKill(session: GeckoSession) = revive(tab, session)
            // A link Gecko won't render itself (a .pdf, .zip, a download link).
            override fun onExternalResponse(session: GeckoSession, response: WebResponse) = saveDownload(response)
        }
        s.contentBlockingDelegate = blockingDelegate(tab)
        s.historyDelegate = object : GeckoSession.HistoryDelegate {
            override fun onVisited(session: GeckoSession, url: String, lastVisitedURL: String?, flags: Int): GeckoResult<Boolean>? {
                if (tab.private || (flags and GeckoSession.HistoryDelegate.VISIT_TOP_LEVEL) == 0) return null
                app.history.add(tab.space, url, tab.title)
                return GeckoResult.fromValue(true)
            }
        }
        s.navigationDelegate = object : GeckoSession.NavigationDelegate {
            override fun onLocationChange(session: GeckoSession, url: String?, perms: MutableList<GeckoSession.PermissionDelegate.ContentPermission>, hasUserGesture: Boolean) {
                tab.url = url ?: ""
                app.handoff.tabsChanged()
                snapshot()
            }
            override fun onCanGoBack(session: GeckoSession, canGoBack: Boolean) { tab.canGoBack = canGoBack }
            override fun onCanGoForward(session: GeckoSession, canGoForward: Boolean) { tab.canGoForward = canGoForward }
            override fun onLoadRequest(session: GeckoSession, request: GeckoSession.NavigationDelegate.LoadRequest): GeckoResult<AllowOrDeny>? {
                val uri = request.uri
                if (!uri.startsWith("http")) return handleExternal(uri, tab)
                // Focus lock: feed sites wait until the timer ends.
                if (focusActive && isDistracting(uri)) {
                    val left = ((store.focusEndsAt - System.currentTimeMillis()) / 60_000L) + 1
                    toast = "Focus is on · ${hostOf(uri)} opens in $left min"
                    return GeckoResult.fromValue(AllowOrDeny.DENY)
                }
                // Links that ask for a new window open as a new tab in the same space.
                if (request.target == GeckoSession.NavigationDelegate.TARGET_WINDOW_NEW) {
                    open(uri, tab.space, tab.private)
                    return GeckoResult.fromValue(AllowOrDeny.DENY)
                }
                // Self-switching spaces: e.g. LinkedIn always opens in Job.
                if (!tab.private && !request.isRedirect) {
                    val rs = ruleSpace(uri)
                    if (rs != null && rs != tab.space) {
                        val wasBlank = tab.url.isEmpty() || tab.url == "about:blank"
                        open(uri, rs)
                        if (wasBlank) close(tab)
                        return GeckoResult.fromValue(AllowOrDeny.DENY)
                    }
                }
                return GeckoResult.fromValue(AllowOrDeny.ALLOW)
            }
        }
        s.promptDelegate = object : GeckoSession.PromptDelegate {
            // A page asked for a file. Hold the request; the UI opens Android's
            // file picker and resolves it. Other prompts (alert/confirm/auth) use
            // the delegate's default, which dismisses them safely for now.
            override fun onFilePrompt(
                session: GeckoSession,
                prompt: GeckoSession.PromptDelegate.FilePrompt,
            ): GeckoResult<GeckoSession.PromptDelegate.PromptResponse> {
                val result = GeckoResult<GeckoSession.PromptDelegate.PromptResponse>()
                filePick = FilePick(prompt, result)
                return result
            }
        }
    }

    /** The user picked [uris] for the waiting file prompt (empty = they backed out). */
    fun deliverFiles(context: Context, uris: List<Uri>) {
        val pick = filePick ?: return
        filePick = null
        val p = pick.prompt
        val response = when {
            uris.isEmpty() -> p.dismiss()
            p.type == GeckoSession.PromptDelegate.FilePrompt.Type.MULTIPLE -> p.confirm(context, uris.toTypedArray())
            else -> p.confirm(context, uris.first())
        }
        pick.result.complete(response)
    }

    /** The file picker closed with nothing chosen; tell the page it was dismissed. */
    fun cancelFiles() {
        val pick = filePick ?: return
        filePick = null
        pick.result.complete(pick.prompt.dismiss())
    }
}
