/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.view.ViewGroup
import android.view.WindowManager
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import app.akibrowser.android.AkiApp
import app.akibrowser.android.MainActivity
import app.akibrowser.android.adblock.shieldAdNote
import app.akibrowser.android.adblock.shieldSummary
import app.akibrowser.android.adblock.trackerTotalLine
import app.akibrowser.android.adblock.uboMissingInPrivateTabs
import app.akibrowser.android.browser.Tab
import app.akibrowser.android.browser.fileChooserMimeSpec
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.widget.AkiWidget
import kotlinx.coroutines.delay
import org.mozilla.geckoview.GeckoSession.PromptDelegate.FilePrompt.Type as FilePromptType
import org.mozilla.geckoview.GeckoView

enum class Overlay { SEARCH, TABS, SETTINGS, MENU, SHIELD }

/** Screen state that is not saved: which sheet is open. */
class Ui {
    var overlay by mutableStateOf<Overlay?>(null)
    /** Search was opened from the page's bar, so Enter loads in the same tab. */
    var searchInPlace by mutableStateOf(false)
}

private val URL_RE = Regex("^(https?://)?([\\w-]+\\.)+[a-z]{2,}(:\\d+)?(/\\S*)?$", RegexOption.IGNORE_CASE)
fun looksLikeUrl(t: String) = !t.contains(' ') && (URL_RE.matches(t) || t.startsWith("http://") || t.startsWith("https://") || t.startsWith("localhost"))
fun toUrl(t: String) = if (t.startsWith("http://") || t.startsWith("https://")) t else "https://$t"

@Composable
fun AkiRoot(app: AkiApp, ui: Ui, onVoice: () -> Unit) {
    val store = app.store
    val browser = app.browser
    val activity = LocalContext.current as MainActivity

    // Resolve the theme once per frame. Reads happen in composition (so a
    // setting or system-scheme change recomposes); the writes to the shared
    // Aki state run in SideEffect, never mid-composition.
    val systemDark = isSystemInDarkTheme()
    val themeMode = store.themeMode
    val accentName = store.accent
    SideEffect {
        Aki.light = when (themeMode) { "light" -> true; "dark" -> false; else -> !systemDark }
        Aki.accent = Accent.of(accentName)
    }

    if (!store.welcomed) {
        Welcome(onDone = { store.setWelcomed(true) })
        return
    }

    val tab = browser.current

    SecureWindow(app, ui, activity)
    FullscreenWindow(app, activity)
    FileUploadBridge(app)

    BackHandler(enabled = ui.overlay != null || browser.peek != null || tab != null || browser.fullscreen) {
        when {
            browser.fullscreen -> tab?.session?.exitFullScreen()
            browser.peek != null -> browser.closePeek()
            ui.overlay != null -> ui.overlay = null
            tab != null && tab.canGoBack -> tab.session.goBack()
            tab != null -> browser.goHome()
        }
    }

    Box(Modifier.fillMaxSize().background(Aki.Bg)) {
        if (tab != null) BrowseLayer(app, ui, tab, onVoice)
        else Home(app, ui, onVoice)

        AnimatedVisibility(ui.overlay == Overlay.SEARCH, enter = fadeIn(tween(140)), exit = fadeOut(tween(120))) {
            Search(app, ui, onGo = activity::go, onVoice = onVoice)
        }
        AnimatedVisibility(ui.overlay == Overlay.TABS, enter = fadeIn(tween(140)) + slideInVertically { it / 12 }, exit = fadeOut(tween(120))) {
            TabsScreen(app, ui)
        }
        AnimatedVisibility(ui.overlay == Overlay.SETTINGS, enter = fadeIn(tween(140)) + slideInVertically { it / 12 }, exit = fadeOut(tween(120))) {
            SettingsScreen(app, ui)
        }
        Sheet(ui.overlay == Overlay.MENU, onDismiss = { ui.overlay = null }) { Menu(app, ui) }
        Sheet(ui.overlay == Overlay.SHIELD, onDismiss = { ui.overlay = null }) { ShieldPanel(app) }
        browser.peek?.let { PeekSheet(app, it) }
        Toast(browser.toast, Aki.light) { browser.toast = null }
        CrashNotice(app)
        ExternalLinkNotice(app)
    }
}

// ---------- the page ----------

@Composable
private fun BrowseLayer(app: AkiApp, ui: Ui, tab: Tab, onVoice: () -> Unit) {
    val context = LocalContext.current
    val view = remember { GeckoView(context) }
    // A Gecko session can only be shown by one view at a time, so let go of
    // it whenever this screen goes away (home, rotation, closing the app).
    DisposableEffect(view) { onDispose { runCatching { view.releaseSession() } } }
    val session = tab.session
    val full = app.browser.fullscreen
    // Full screen (video): the page fills the window with no insets, bar or banner.
    // imePadding: otherwise the page shrinks above the keyboard instead of hiding under it.
    Column(Modifier.fillMaxSize().then(if (full) Modifier else Modifier.windowInsetsPadding(WindowInsets.statusBars).imePadding())) {
        if (!full && tab.private && uboMissingInPrivateTabs(app.adBlocker.status)) PrivateAdBlockBanner(app)
        AndroidView(
            factory = { (view.parent as? ViewGroup)?.removeView(view); view },
            update = { v ->
                if (v.session !== session) {
                    runCatching { v.releaseSession() }
                    if (session.isOpen) runCatching { v.setSession(session) }
                }
            },
            modifier = Modifier.weight(1f).fillMaxWidth(),
        )
        if (!full) PageBar(app, ui, tab)
    }
}

@Composable
private fun PageBar(app: AkiApp, ui: Ui, tab: Tab) {
    val loading = tab.progress in 1..99
    val progress by animateFloatAsState(if (loading) tab.progress / 100f else 1f, tween(220), label = "p")
    Box(Modifier.fillMaxWidth().background(Aki.Bg).windowInsetsPadding(WindowInsets.navigationBars)) {
        if (loading) Box(Modifier.fillMaxWidth(progress).height(2.dp).background(Aki.DawnH))
        Row(Modifier.padding(horizontal = 12.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Row(
                Modifier.weight(1f).height(46.dp).glass(RoundedCornerShape(15.dp))
                    .clickable { ui.searchInPlace = true; ui.overlay = Overlay.SEARCH }
                    .padding(start = 6.dp, end = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                ShieldButton(tab.blocked.size) { ui.overlay = Overlay.SHIELD }
                Text(
                    tab.host.ifEmpty { tab.url }, color = Aki.Ink, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f).padding(horizontal = 6.dp),
                )
                IconBtn(if (loading) "close" else "reload", Aki.Mute, "Reload") {
                    if (loading) tab.session.stop() else tab.session.reload()
                }
            }
            Spacer(Modifier.width(8.dp))
            TabCount(app.browser.tabs.size, Aki.Ink) { ui.overlay = Overlay.TABS }
            IconBtn("dots", Aki.Ink, "Menu") { ui.overlay = Overlay.MENU }
        }
    }
}

/**
 * Marks the window secure (FLAG_SECURE) whenever anything private is on screen,
 * so private tabs stay out of screenshots, screen recording and the Recents
 * thumbnail. Toggled live as the user moves in and out of private content; the
 * flag covers GeckoView's SurfaceView too. (S2; matches Firefox for Android.)
 */
@Composable
private fun SecureWindow(app: AkiApp, ui: Ui, activity: MainActivity) {
    val secure by remember {
        derivedStateOf {
            secureWindowNeeded(
                currentPrivate = app.browser.current?.private == true,
                peekPrivate = app.browser.peek?.private == true,
                tabsOverlayOpen = ui.overlay == Overlay.TABS,
                anyPrivateTab = app.browser.tabs.any { it.private },
            )
        }
    }
    DisposableEffect(secure) {
        val window = activity.window
        if (secure) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        onDispose { window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE) }
    }
}

/**
 * Immersive full-screen for video (item 3): while a page is full-screen, hide
 * the status and navigation bars and keep the screen on; restore both when it
 * ends or the screen goes away. A swipe from the edge brings the bars back
 * without leaving full screen.
 */
@Composable
private fun FullscreenWindow(app: AkiApp, activity: MainActivity) {
    val full = app.browser.fullscreen
    DisposableEffect(full) {
        val window = activity.window
        val bars = WindowInsetsControllerCompat(window, window.decorView)
        if (full) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            bars.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            bars.hide(WindowInsetsCompat.Type.systemBars())
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            bars.show(WindowInsetsCompat.Type.systemBars())
        }
        onDispose {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            bars.show(WindowInsetsCompat.Type.systemBars())
        }
    }
}

/**
 * Bridges a web page's file picker to Android's (item 3, next release). When a
 * page asks for a file, this opens the system picker with the page's accepted
 * types and hands the chosen file(s) back; backing out tells the page nothing
 * was chosen, so the form isn't left waiting.
 */
@Composable
private fun FileUploadBridge(app: AkiApp) {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        if (res.resultCode != Activity.RESULT_OK || res.data == null) app.browser.cancelFiles()
        else app.browser.deliverFiles(context, pickedUris(res.data!!))
    }
    val pick = app.browser.filePick
    LaunchedEffect(pick) {
        if (pick == null) return@LaunchedEffect
        val (type, extra) = fileChooserMimeSpec(pick.prompt.mimeTypes)
        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            setType(type)
            if (extra.isNotEmpty()) putExtra(Intent.EXTRA_MIME_TYPES, extra)
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, pick.prompt.type == FilePromptType.MULTIPLE)
        }
        runCatching { launcher.launch(intent) }.onFailure { app.browser.cancelFiles() }
    }
}

/** The URIs a file picker returned: the multi-select clip data, or the single data URI. */
private fun pickedUris(data: Intent): List<Uri> {
    data.clipData?.let { clip -> return (0 until clip.itemCount).mapNotNull { clip.getItemAt(it).uri } }
    return listOfNotNull(data.data)
}

/**
 * A quiet one-line warning in private tabs when uBlock Origin is running but
 * Gecko refused it there, with a Try again button. [AdBlocker.retryPrivate]
 * runs on every resume, so this usually clears itself; a successful retry also
 * reloads the open private pages, so the warning never clears over an
 * unfiltered page.
 */
@Composable
private fun PrivateAdBlockBanner(app: AkiApp) {
    Row(
        Modifier.fillMaxWidth().background(Aki.D2.copy(alpha = 0.12f)).padding(horizontal = 16.dp, vertical = 10.dp)
            .semantics { contentDescription = "Ad blocker not running in private tabs" },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LineIcon("mask", Aki.D2, 18.dp)
        Text(
            "uBlock Origin is not running in private tabs.",
            color = Aki.Ink, fontSize = 13.sp, modifier = Modifier.weight(1f).padding(start = 10.dp),
        )
        Text(
            "Try again", color = Aki.D2, fontSize = 13.sp, fontWeight = FontWeight.Medium,
            modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { app.adBlocker.retryPrivate() }.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

/** Green shield with the page's blocked count; pulses each time it blocks one. */
@Composable
private fun ShieldButton(count: Int, onClick: () -> Unit) {
    var pulse by remember { mutableStateOf(0) }
    LaunchedEffect(count) { if (count > 0) pulse++ }
    val glow = remember { androidx.compose.animation.core.Animatable(0f) }
    LaunchedEffect(pulse) { if (pulse > 0) { glow.snapTo(1f); glow.animateTo(0f, tween(700)) } }
    Row(
        Modifier.height(36.dp).clip(RoundedCornerShape(11.dp)).clickable(onClick = onClick).padding(horizontal = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(contentAlignment = Alignment.Center) {
            Box(Modifier.size(26.dp).scale(1f + glow.value * 0.5f).alpha(glow.value * 0.5f).background(Aki.Green, CircleShape))
            LineIcon("shield", Aki.Green, 17.dp)
        }
        if (count > 0) Text("$count", color = Aki.Green, fontFamily = Aki.Mono, fontSize = 12.sp, modifier = Modifier.padding(start = 4.dp))
    }
}

// ---------- shared bits ----------

@Composable
fun IconBtn(icon: String, tint: Color, label: String, size: androidx.compose.ui.unit.Dp = 44.dp, onClick: () -> Unit) {
    Box(
        Modifier.size(size).clip(CircleShape).clickable(onClick = onClick).semanticsLabel(label),
        contentAlignment = Alignment.Center,
    ) { LineIcon(icon, tint, 20.dp) }
}

fun Modifier.semanticsLabel(label: String) = this.semantics { contentDescription = label; role = Role.Button }

@Composable
fun TabCount(n: Int, color: Color, onClick: () -> Unit) {
    Box(
        Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).border(1.dp, color.copy(alpha = 0.22f), RoundedCornerShape(14.dp)).clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Text(if (n > 99) "∞" else "$n", color = color, fontFamily = Aki.Mono, fontSize = 13.sp) }
}

/** The home page's search bar: search icon, placeholder, mic, then tabs and menu. */
@Composable
fun SearchBar(app: AkiApp, ui: Ui, placeholder: String, light: Boolean, onVoice: () -> Unit, showMenu: Boolean = true) {
    val ink = if (light) Aki.LightInk else Aki.Ink
    val mute = if (light) Aki.LightMute else Aki.Faint
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.weight(1f)) {
            Row(
                Modifier.fillMaxWidth().height(52.dp).glass(RoundedCornerShape(18.dp), light)
                    .clickable { ui.searchInPlace = false; ui.overlay = Overlay.SEARCH }
                    .padding(start = 16.dp, end = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                LineIcon("search", mute, 18.dp)
                Text(placeholder, color = mute, fontSize = 15.sp, modifier = Modifier.weight(1f).padding(start = 12.dp), maxLines = 1)
                IconBtn("mic", mute, "Voice search", 44.dp, onVoice)
            }
            // dawn hairline under the bar
            Box(Modifier.align(Alignment.BottomCenter).padding(horizontal = 22.dp).fillMaxWidth().height(1.dp).background(Aki.DawnH).alpha(0.9f))
        }
        Spacer(Modifier.width(8.dp))
        TabCount(app.browser.tabs.size, ink) { ui.overlay = Overlay.TABS }
        if (showMenu) IconBtn("dots", ink, "Menu") { ui.overlay = Overlay.MENU }
    }
}

@Composable
private fun Toast(text: String?, light: Boolean, onGone: () -> Unit) {
    LaunchedEffect(text) { if (text != null) { delay(2600); onGone() } }
    Box(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.statusBars).padding(top = 12.dp), contentAlignment = Alignment.TopCenter) {
        AnimatedVisibility(text != null, enter = fadeIn() + slideInVertically { -it }, exit = fadeOut()) {
            Text(
                text ?: "", color = Aki.Ink, fontSize = 13.sp,
                modifier = Modifier.clip(RoundedCornerShape(16.dp)).background(Color(0xF01A1722)).border(1.dp, Aki.Line, RoundedCornerShape(16.dp)).padding(horizontal = 16.dp, vertical = 10.dp),
            )
        }
    }
}

/** After a crash: a small card with Copy details / Dismiss (nothing is sent anywhere). */
@Composable
private fun CrashNotice(app: AkiApp) {
    val file = remember { app.crashFile() }
    var text by remember { mutableStateOf(runCatching { if (file.exists()) file.readText() else null }.getOrNull()) }
    val clipboard = androidx.compose.ui.platform.LocalClipboardManager.current
    val t = text ?: return
    val done = { runCatching { file.delete() }; text = null }
    Box(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.statusBars).padding(12.dp), contentAlignment = Alignment.TopCenter) {
        Column(
            Modifier.widthIn(max = 520.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Color(0xF51A1722))
                .border(1.dp, Aki.Line, RoundedCornerShape(20.dp)).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Aki closed unexpectedly last time", color = Aki.Ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
            Text("Copy the details and send them over so it can be fixed. Nothing is sent automatically.", color = Aki.Mute, fontSize = 13.sp)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Copy details", color = Color(0xFF1B1020), fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(Aki.DawnH).clickable {
                        clipboard.setText(androidx.compose.ui.text.AnnotatedString(t)); app.browser.toast = "Crash details copied"; done()
                    }.padding(horizontal = 14.dp, vertical = 9.dp))
                Text("Dismiss", color = Aki.Ink, fontSize = 13.sp,
                    modifier = Modifier.clip(RoundedCornerShape(12.dp)).glass(RoundedCornerShape(12.dp)).clickable { done() }.padding(horizontal = 14.dp, vertical = 9.dp))
            }
        }
    }
}

/**
 * The "open in another app?" confirmation (B12). It names the real target —
 * scheme and host — so a page can't disguise where a tap would go, and Aki
 * never launches another app until the person taps Open.
 */
@Composable
private fun ExternalLinkNotice(app: AkiApp) {
    val p = app.browser.externalPrompt ?: return
    Box(
        Modifier.fillMaxSize().background(Color(0x99000000))
            .clickable(remember { MutableInteractionSource() }, null) { app.browser.dismissExternal() },
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier.widthIn(max = 420.dp).fillMaxWidth().padding(24.dp)
                .clip(RoundedCornerShape(20.dp)).background(Color(0xF51A1722))
                .border(1.dp, Aki.Line, RoundedCornerShape(20.dp))
                .clickable(remember { MutableInteractionSource() }, null) {}
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Open this link in another app?", color = Aki.Ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
            Text("${p.scheme} · ${p.host}", color = Aki.Mute, fontSize = 13.sp, fontFamily = Aki.Mono)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "Open", color = Color(0xFF1B1020), fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(Aki.DawnH)
                        .clickable { app.browser.launchExternal(p.uri) }
                        .semantics { contentDescription = "Open this link in another app" }
                        .padding(horizontal = 14.dp, vertical = 9.dp),
                )
                Text(
                    "Cancel", color = Aki.Ink, fontSize = 13.sp,
                    modifier = Modifier.clip(RoundedCornerShape(12.dp)).glass(RoundedCornerShape(12.dp))
                        .clickable { app.browser.dismissExternal() }
                        .semantics { contentDescription = "Cancel opening another app" }
                        .padding(horizontal = 14.dp, vertical = 9.dp),
                )
            }
        }
    }
}

/** A bottom sheet on a dimmed backdrop; tap outside to close. */
@Composable
fun Sheet(visible: Boolean, onDismiss: () -> Unit, content: @Composable () -> Unit) {
    AnimatedVisibility(visible, enter = fadeIn(tween(120)), exit = fadeOut(tween(120))) {
        Box(Modifier.fillMaxSize().background(Color(0x99000000)).clickable(remember { MutableInteractionSource() }, null, onClick = onDismiss))
    }
    AnimatedVisibility(visible, enter = slideInVertically(tween(260)) { it }, exit = slideOutVertically(tween(200)) { it }) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)).background(Color(0xFF15131C))
                    .border(1.dp, Aki.Line, RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                    .clickable(remember { MutableInteractionSource() }, null) {}
                    .windowInsetsPadding(WindowInsets.navigationBars).padding(20.dp),
            ) {
                Box(Modifier.align(Alignment.CenterHorizontally).size(36.dp, 4.dp).background(Color(0x33FFFFFF), CircleShape))
                Spacer(Modifier.height(16.dp))
                content()
            }
        }
    }
}

@Composable
private fun MenuRow(icon: String, label: String, detail: String? = null, tint: Color = Aki.Ink, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(52.dp).clip(RoundedCornerShape(14.dp)).clickable(onClick = onClick).padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LineIcon(icon, tint, 20.dp)
        Text(label, color = Aki.Ink, fontSize = 15.sp, modifier = Modifier.weight(1f).padding(start = 14.dp))
        if (detail != null) Text(detail, color = Aki.Mute, fontSize = 13.sp, fontFamily = Aki.Mono)
    }
}

@Composable
private fun Menu(app: AkiApp, ui: Ui) {
    val b = app.browser
    val tab = b.current
    val context = LocalContext.current
    if (tab != null) {
        Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
            IconBtn("back", if (tab.canGoBack) Aki.Ink else Aki.Faint, "Back") { tab.session.goBack() }
            IconBtn("forward", if (tab.canGoForward) Aki.Ink else Aki.Faint, "Forward") { tab.session.goForward() }
            IconBtn("home", Aki.Ink, "Home") { ui.overlay = null; b.goHome() }
            IconBtn("share", Aki.Ink, "Share") {
                ui.overlay = null
                context.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, tab.url), null))
            }
        }
        MenuRow("plus", "Add to quick tabs", tab.space) {
            val list = app.store.quickTabs[tab.space].orEmpty()
            if (list.none { it.url == tab.url }) {
                val name = tab.title.ifBlank { tab.host }.split(" ", "-", "|", "·").first().take(14)
                app.store.setQuickTabs(tab.space, list + QuickTab(name, tab.url))
                AkiWidget.refresh(context)
            }
            b.toast = "Added to ${tab.space} quick tabs"; ui.overlay = null
        }
    }
    FocusRow(app)
    MenuRow("mask", "New private tab") { ui.overlay = null; b.open("about:blank", private = true); ui.searchInPlace = true; ui.overlay = Overlay.SEARCH }
    MenuRow("settings", "Settings") { ui.overlay = Overlay.SETTINGS }
}

@Composable
private fun FocusRow(app: AkiApp) {
    val b = app.browser
    val now by produceState(System.currentTimeMillis()) { while (true) { value = System.currentTimeMillis(); delay(1000) } }
    val left = (app.store.focusEndsAt - now).coerceAtLeast(0)
    Row(Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        LineIcon("timer", if (left > 0) Aki.D2 else Aki.Ink, 20.dp)
        if (left > 0) {
            Text("Focus lock", color = Aki.Ink, fontSize = 15.sp, modifier = Modifier.weight(1f).padding(start = 14.dp))
            Text(fmt(left), color = Aki.D2, fontFamily = Aki.Mono, fontSize = 14.sp)
            Spacer(Modifier.width(10.dp))
            Chip("End", false) { b.stopFocus() }
        } else {
            Text("Focus", color = Aki.Ink, fontSize = 15.sp, modifier = Modifier.weight(1f).padding(start = 14.dp))
            listOf(15, 25, 50).forEach { m -> Spacer(Modifier.width(6.dp)); Chip("$m", m == app.store.focusMinutes) { b.startFocus(m); b.toast = "Focus on for $m min · feeds are locked" } }
        }
    }
}

fun fmt(ms: Long): String { val s = ms / 1000; return "%d:%02d".format(s / 60, s % 60) }

@Composable
fun Chip(label: String, on: Boolean, light: Boolean = Aki.light, onClick: () -> Unit) {
    val shape = RoundedCornerShape(12.dp)
    Box(
        Modifier.height(36.dp).clip(shape)
            .then(if (on) Modifier.background(if (light) Color.White else Color(0x24FFFFFF)) else Modifier)
            .border(1.dp, if (light) Color(0x22000000) else Aki.Line, shape)
            .clickable(onClick = onClick).padding(horizontal = 14.dp),
        contentAlignment = Alignment.Center,
    ) { Text(label, color = if (light) Aki.LightInk else if (on) Aki.Ink else Aki.Mute, fontSize = 13.sp, fontWeight = if (on) FontWeight.Medium else FontWeight.Normal) }
}

@Composable
private fun ShieldPanel(app: AkiApp) {
    val tab = app.browser.current
    Row(verticalAlignment = Alignment.CenterVertically) {
        LineIcon("shield", Aki.Green, 22.dp)
        // "Ad blocking" is the plain name desktop uses. The old mono "N all time"
        // named no source, so it is gone; the cumulative line is below, named.
        Text("Ad blocking", color = Aki.Ink, fontSize = 18.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(start = 10.dp).weight(1f))
    }
    Spacer(Modifier.height(6.dp))
    Text(
        shieldSummary(tab?.blocked?.size ?: 0, tab?.host ?: ""),
        color = Aki.Mute, fontSize = 14.sp,
    )
    Spacer(Modifier.height(2.dp))
    Text(trackerTotalLine(app.store.blockedTotal), color = Aki.Faint, fontSize = 13.sp)
    Spacer(Modifier.height(12.dp))
    if (tab != null && tab.blocked.isNotEmpty()) {
        LazyColumn(Modifier.fillMaxWidth().height((tab.blocked.size.coerceAtMost(6) * 40).dp)) {
            items(tab.blocked) { h ->
                Row(Modifier.fillMaxWidth().height(40.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(6.dp).background(Aki.Green, CircleShape))
                    Text(h, color = Aki.Ink, fontSize = 14.sp, fontFamily = Aki.Mono, modifier = Modifier.padding(start = 12.dp))
                }
            }
        }
    }
    Spacer(Modifier.height(8.dp))
    MonoLabel(shieldAdNote(app.adBlocker.status))
}
