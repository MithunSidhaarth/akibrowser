/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.data

import android.content.Context
import android.content.SharedPreferences
import android.os.Handler
import android.os.Looper
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject

/** A shortcut on the home page. */
data class QuickTab(val name: String, val url: String)

/** Self-switching rule: open [host] (and its subdomains) in [space]. */
data class SiteRule(val host: String, val space: String)

enum class SearchEngine(val label: String, val query: String, val suggest: String?) {
    GOOGLE("Google", "https://www.google.com/search?q=", "https://suggestqueries.google.com/complete/search?client=firefox&q="),
    DUCKDUCKGO("DuckDuckGo", "https://duckduckgo.com/?q=", "https://duckduckgo.com/ac/?type=list&q="),
    BRAVE("Brave", "https://search.brave.com/search?q=", null),
    BING("Bing", "https://www.bing.com/search?q=", null),
}

object Spaces {
    const val JOB = "Job"
    const val WORK = "Work"
    const val HOME = "Home"
    val all = listOf(JOB, WORK, HOME)
    /** GeckoView context id: each space has its own cookies, logins and storage. */
    fun contextId(space: String) = "aki-space-" + space.lowercase()
}

/**
 * All settings and small data, kept in SharedPreferences. Fields are Compose
 * state so the UI updates the moment a value changes.
 */
class Store(context: Context) {
    private val p: SharedPreferences = context.getSharedPreferences("aki", Context.MODE_PRIVATE)
    private val main = Handler(Looper.getMainLooper())
    private val blockedWrites = WriteCoalescer()

    var welcomed by mutableStateOf(p.getBoolean("welcomed", false))
        private set
    var engine by mutableStateOf(enumOr(p.getString("engine", null), SearchEngine.GOOGLE))
        private set
    var suggestions by mutableStateOf(p.getBoolean("suggestions", true))
        private set
    var autoSpaces by mutableStateOf(p.getBoolean("autoSpaces", true))
        private set
    /** "system" (follow the phone), "light" or "dark". */
    var themeMode by mutableStateOf(p.getString("themeMode", "system") ?: "system")
        private set
    /** Accent name; the ui layer maps it to a colour. Empty falls back to the default. */
    var accent by mutableStateOf(p.getString("accent", "") ?: "")
        private set
    var workStart by mutableIntStateOf(p.getInt("workStart", 9))
        private set
    var workEnd by mutableIntStateOf(p.getInt("workEnd", 18))
        private set
    var workWeekdaysOnly by mutableStateOf(p.getBoolean("workWeekdaysOnly", true))
        private set
    var currentSpace by mutableStateOf(p.getString("space", Spaces.HOME) ?: Spaces.HOME)
        private set
    var blockedTotal by mutableLongStateOf(p.getLong("blockedTotal", 0L))
        private set
    var focusEndsAt by mutableLongStateOf(p.getLong("focusEndsAt", 0L))
        private set
    var focusMinutes by mutableIntStateOf(p.getInt("focusMinutes", 25))
        private set
    var note by mutableStateOf(p.getString("note", "") ?: "")
        private set
    var handoffUrl by mutableStateOf(p.getString("handoffUrl", "") ?: "")
        private set
    var handoffCode by mutableStateOf(p.getString("handoffCode", "") ?: "")
        private set
    /** The open tabs from the last run, for session restore (SessionSnapshot format). */
    var savedTabs by mutableStateOf(p.getString("savedTabs", "") ?: "")
        private set

    val siteRules = mutableStateListOf<SiteRule>().apply { addAll(loadRules()) }
    val distracting = mutableStateListOf<String>().apply { addAll(loadList("distracting", DEFAULT_DISTRACTING)) }
    val quickTabs = mutableStateMapOf<String, List<QuickTab>>().apply { Spaces.all.forEach { put(it, loadQuick(it)) } }

    @JvmName("saveWelcomed") fun setWelcomed(v: Boolean) { welcomed = v; p.edit().putBoolean("welcomed", v).apply() }
    @JvmName("saveEngine") fun setEngine(v: SearchEngine) { engine = v; p.edit().putString("engine", v.name).apply() }
    @JvmName("saveSuggestions") fun setSuggestions(v: Boolean) { suggestions = v; p.edit().putBoolean("suggestions", v).apply() }
    @JvmName("saveAutoSpaces") fun setAutoSpaces(v: Boolean) { autoSpaces = v; p.edit().putBoolean("autoSpaces", v).apply() }
    @JvmName("saveThemeMode") fun setThemeMode(v: String) { themeMode = v; p.edit().putString("themeMode", v).apply() }
    @JvmName("saveAccent") fun setAccent(v: String) { accent = v; p.edit().putString("accent", v).apply() }
    fun setWorkHours(start: Int, end: Int) { workStart = start; workEnd = end; p.edit().putInt("workStart", start).putInt("workEnd", end).apply() }
    @JvmName("saveWorkWeekdaysOnly") fun setWorkWeekdaysOnly(v: Boolean) { workWeekdaysOnly = v; p.edit().putBoolean("workWeekdaysOnly", v).apply() }
    fun setSpace(v: String) { currentSpace = v; p.edit().putString("space", v).apply() }
    @JvmName("saveSavedTabs") fun setSavedTabs(v: String) { savedTabs = v; p.edit().putString("savedTabs", v).apply() }
    /**
     * Counts in memory and writes to disk at most every [BLOCKED_FLUSH_MS] (B14).
     * An ad-heavy page fires hundreds of block events, and a disk write for
     * each one makes Android wait for them when Aki leaves the screen (an ANR
     * risk). If the process dies, up to a few seconds of counts are lost: it's a tally.
     */
    fun addBlocked(n: Int) {
        blockedTotal += n
        if (blockedWrites.onEvent()) main.postDelayed({ flushBlocked() }, BLOCKED_FLUSH_MS)
    }

    /** Writes the blocked count now. Also called when Aki leaves the screen. */
    fun flushBlocked() {
        blockedWrites.onFlush()
        p.edit().putLong("blockedTotal", blockedTotal).apply()
    }

    fun setFocus(endsAt: Long, minutes: Int = focusMinutes) {
        focusEndsAt = endsAt; focusMinutes = minutes
        p.edit().putLong("focusEndsAt", endsAt).putInt("focusMinutes", minutes).apply()
    }
    @JvmName("saveNote") fun setNote(v: String) { note = v; p.edit().putString("note", v).apply() }
    fun setHandoff(url: String, code: String) {
        handoffUrl = url.trim().trimEnd('/'); handoffCode = code.trim()
        p.edit().putString("handoffUrl", handoffUrl).putString("handoffCode", handoffCode).apply()
    }

    fun setQuickTabs(space: String, list: List<QuickTab>) {
        quickTabs[space] = list
        val a = JSONArray()
        list.forEach { a.put(JSONObject().put("name", it.name).put("url", it.url)) }
        p.edit().putString("quick-$space", a.toString()).apply()
    }

    fun setRules(list: List<SiteRule>) {
        siteRules.clear(); siteRules.addAll(list)
        val a = JSONArray()
        list.forEach { a.put(JSONObject().put("host", it.host).put("space", it.space)) }
        p.edit().putString("rules", a.toString()).apply()
    }

    fun setDistracting(list: List<String>) {
        distracting.clear(); distracting.addAll(list)
        p.edit().putString("distracting", JSONArray(list).toString()).apply()
    }

    private fun loadQuick(space: String): List<QuickTab> {
        val raw = p.getString("quick-$space", null) ?: return DEFAULT_QUICK[space] ?: emptyList()
        return runCatching {
            val a = JSONArray(raw)
            (0 until a.length()).map { a.getJSONObject(it).let { o -> QuickTab(o.getString("name"), o.getString("url")) } }
        }.getOrDefault(emptyList())
    }

    private fun loadRules(): List<SiteRule> {
        val raw = p.getString("rules", null) ?: return DEFAULT_RULES
        return runCatching {
            val a = JSONArray(raw)
            (0 until a.length()).map { a.getJSONObject(it).let { o -> SiteRule(o.getString("host"), o.getString("space")) } }
        }.getOrDefault(DEFAULT_RULES)
    }

    private fun loadList(key: String, def: List<String>): List<String> {
        val raw = p.getString(key, null) ?: return def
        return runCatching { val a = JSONArray(raw); (0 until a.length()).map { a.getString(it) } }.getOrDefault(def)
    }

    private inline fun <reified T : Enum<T>> enumOr(name: String?, def: T): T =
        runCatching { enumValueOf<T>(name ?: "") }.getOrDefault(def)

    companion object {
        const val BLOCKED_FLUSH_MS = 3_000L
        val DEFAULT_DISTRACTING = listOf("youtube.com", "instagram.com", "x.com", "twitter.com", "reddit.com", "facebook.com", "tiktok.com", "netflix.com")
        val DEFAULT_RULES = listOf(
            SiteRule("linkedin.com", Spaces.JOB),
            SiteRule("naukri.com", Spaces.JOB),
            SiteRule("indeed.com", Spaces.JOB),
            SiteRule("github.com", Spaces.WORK),
            SiteRule("youtube.com", Spaces.HOME),
            SiteRule("netflix.com", Spaces.HOME),
        )
        val DEFAULT_QUICK = mapOf(
            Spaces.JOB to listOf(
                QuickTab("LinkedIn", "https://www.linkedin.com/jobs/"),
                QuickTab("Mail", "https://mail.google.com/"),
                QuickTab("Calendar", "https://calendar.google.com/"),
                QuickTab("Docs", "https://docs.google.com/"),
            ),
            Spaces.WORK to listOf(
                QuickTab("Mail", "https://mail.google.com/"),
                QuickTab("Calendar", "https://calendar.google.com/"),
                QuickTab("GitHub", "https://github.com/"),
                QuickTab("Docs", "https://docs.google.com/"),
                QuickTab("Chat", "https://chatgpt.com/"),
                QuickTab("Maps", "https://maps.google.com/"),
                QuickTab("WhatsApp", "https://web.whatsapp.com/"),
                QuickTab("YouTube", "https://www.youtube.com/"),
            ),
            Spaces.HOME to listOf(
                QuickTab("YouTube", "https://www.youtube.com/"),
                QuickTab("WhatsApp", "https://web.whatsapp.com/"),
                QuickTab("Maps", "https://maps.google.com/"),
                QuickTab("Mail", "https://mail.google.com/"),
                QuickTab("Chat", "https://chatgpt.com/"),
            ),
        )
    }
}

/** Per-space browsing history: newest first, capped, stored as one small JSON file per space. */
class HistoryStore(private val context: Context) {
    data class Entry(val url: String, val title: String, val at: Long)

    private val cache = HashMap<String, MutableList<Entry>>()

    @Synchronized
    fun list(space: String): List<Entry> = load(space).toList()

    @Synchronized
    fun add(space: String, url: String, title: String) {
        if (!url.startsWith("http")) return
        val l = load(space)
        l.removeAll { it.url == url }
        l.add(0, Entry(url, title, System.currentTimeMillis()))
        while (l.size > MAX) l.removeAt(l.size - 1)
        save(space, l)
    }

    @Synchronized
    fun retitle(space: String, url: String, title: String) {
        val l = load(space)
        val i = l.indexOfFirst { it.url == url }
        if (i >= 0 && title.isNotBlank()) { l[i] = l[i].copy(title = title); save(space, l) }
    }

    @Synchronized
    fun clear(space: String) { cache[space] = mutableListOf(); file(space).delete() }

    private fun file(space: String) = java.io.File(context.filesDir, "history-" + space.lowercase() + ".json")

    private fun load(space: String): MutableList<Entry> = cache.getOrPut(space) {
        val f = file(space)
        if (!f.exists()) return@getOrPut mutableListOf()
        runCatching {
            val a = JSONArray(f.readText())
            (0 until a.length()).map { a.getJSONObject(it).let { o -> Entry(o.getString("u"), o.optString("t"), o.optLong("a")) } }.toMutableList()
        }.getOrDefault(mutableListOf())
    }

    private fun save(space: String, l: List<Entry>) {
        val a = JSONArray()
        l.forEach { a.put(JSONObject().put("u", it.url).put("t", it.title).put("a", it.at)) }
        val text = a.toString()
        val f = file(space)
        io.execute { runCatching { f.writeText(text) } }
    }

    private val io = java.util.concurrent.Executors.newSingleThreadExecutor()

    companion object { const val MAX = 400 }
}
