/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.AkiApp
import app.akibrowser.android.browser.hostOf
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.data.Spaces
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

/** The command bar, open: quick tabs, the search engine's suggestions, then this space's history. */
@Composable
fun Search(app: AkiApp, ui: Ui, onGo: (String) -> Unit, onVoice: () -> Unit) {
    val start = if (ui.searchInPlace) app.browser.current?.url.orEmpty().takeIf { it.startsWith("http") }.orEmpty() else ""
    var field by remember { mutableStateOf(TextFieldValue(start, TextRange(0, start.length))) }
    val q = field.text.trim()
    val focus = remember { FocusRequester() }
    LaunchedEffect(Unit) { focus.requestFocus() }

    // In a private tab, suggestions are off: a suggestion request would send every
    // keystroke to the search engine, which a private tab must not do.
    val inPrivate = app.browser.current?.private == true
    var suggestions by remember { mutableStateOf(emptyList<String>()) }
    LaunchedEffect(q, app.store.engine, app.store.suggestions, inPrivate) {
        val api = app.store.engine.suggest
        val allowed = shouldFetchSuggestions(q, inPrivate, app.store.suggestions, api != null, q == start, looksLikeUrl(q))
        if (!allowed || api == null) { suggestions = emptyList(); return@LaunchedEffect }
        delay(120) // wait for a pause in typing
        suggestions = withContext(Dispatchers.IO) { fetchSuggestions(api + Uri.encode(q)) }
    }

    val quick = remember(q) {
        if (q.isEmpty()) emptyList() else Spaces.all.flatMap { s -> app.store.quickTabs[s].orEmpty().map { s to it } }
            .filter { (_, t) -> t.name.contains(q, true) || hostOf(t.url).contains(q, true) }.distinctBy { it.second.url }.take(3)
    }
    val history = remember(q) {
        val all = app.history.list(app.store.currentSpace)
        (if (q.isEmpty()) all else all.filter { it.title.contains(q, true) || it.url.contains(q, true) }).take(if (q.isEmpty()) 6 else 4)
    }
    val openTabs = remember(q) { if (q.isEmpty()) emptyList() else app.browser.tabs.filter { it.title.contains(q, true) || it.url.contains(q, true) }.take(3) }

    Column(Modifier.fillMaxSize().background(Aki.Bg).windowInsetsPadding(WindowInsets.statusBars).imePadding().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Row(
                Modifier.weight(1f).height(54.dp).clip(RoundedCornerShape(18.dp)).background(Color(0x12FFFFFF))
                    .border(1.dp, Aki.D2.copy(alpha = 0.6f), RoundedCornerShape(18.dp)).padding(start = 16.dp, end = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                LineIcon("search", Aki.Mute, 18.dp)
                BasicTextField(
                    value = field, onValueChange = { field = it }, singleLine = true,
                    textStyle = TextStyle(color = Aki.Ink, fontSize = 17.sp),
                    cursorBrush = SolidColor(Aki.accentColor),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Go, autoCorrectEnabled = false),
                    keyboardActions = KeyboardActions(onGo = { onGo(q) }),
                    modifier = Modifier.weight(1f).padding(horizontal = 12.dp).focusRequester(focus),
                    decorationBox = { inner ->
                        if (field.text.isEmpty()) Text("Search with ${app.store.engine.label} or type URL", color = Aki.Faint, fontSize = 17.sp, maxLines = 1)
                        inner()
                    },
                )
                if (field.text.isNotEmpty()) IconBtn("close", Aki.Mute, "Clear", 40.dp) { field = TextFieldValue("") }
                else IconBtn("mic", Aki.Mute, "Voice search", 40.dp, onVoice)
            }
            Text("Cancel", color = Aki.Mute, fontSize = 15.sp, modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { ui.overlay = null }.padding(12.dp))
        }
        LazyColumn(Modifier.fillMaxWidth().weight(1f), contentPadding = androidx.compose.foundation.layout.PaddingValues(top = 16.dp, bottom = 16.dp)) {
            if (quick.isNotEmpty()) {
                item { Section("Quick tabs") }
                items(quick) { (s, t) ->
                    // From a private tab, a quick tab opens privately too, not in a normal space.
                    QuickRow(t, q, s) {
                        if (inPrivate) app.browser.open(t.url, private = true) else app.browser.open(t.url, s)
                        ui.overlay = null
                    }
                }
            }
            if (openTabs.isNotEmpty()) {
                item { Section("Open tabs") }
                items(openTabs) { t -> Line("tabs", t.title.ifBlank { t.host }, t.host, t.space) { app.browser.switchSpace(t.space); app.browser.select(t); ui.overlay = null } }
            }
            if (suggestions.isNotEmpty()) {
                item { Section(app.store.engine.label) }
                items(suggestions) { s -> Line("search", s, null, null) { onGo(s) } }
            }
            if (history.isNotEmpty()) {
                item { Section(if (q.isEmpty()) "Recent in ${app.store.currentSpace}" else "History") }
                items(history) { h -> Line("globe", h.title.ifBlank { hostOf(h.url) }, hostOf(h.url), null) { onGo(h.url) } }
            }
        }
        // handy keys for typing addresses
        Row(Modifier.padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("www.", ".com", ".in", "/").forEach { k ->
                Chip(k, false) {
                    val t = field.text + k
                    field = TextFieldValue(t, TextRange(t.length))
                }
            }
        }
    }
}

@Composable
private fun Section(title: String) = MonoLabel(title, modifier = Modifier.padding(start = 4.dp, top = 14.dp, bottom = 6.dp))

@Composable
private fun QuickRow(t: QuickTab, q: String, space: String, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x0DFFFFFF)).clickable(onClick = onClick).padding(10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        SiteTile(t, 40.dp, RoundedCornerShape(12.dp))
        Column(Modifier.weight(1f).padding(start = 14.dp)) {
            val i = t.name.indexOf(q, ignoreCase = true)
            Text(buildAnnotatedString {
                if (i >= 0) {
                    append(t.name.substring(0, i))
                    withStyle(SpanStyle(color = Color(0xFFFF9EC4))) { append(t.name.substring(i, i + q.length)) }
                    append(t.name.substring(i + q.length))
                } else append(t.name)
            }, color = Aki.Ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
            Text(hostOf(t.url), color = Aki.Mute, fontSize = 12.sp)
        }
        Box(Modifier.size(6.dp).background(Aki.spaceColor(space), CircleShape))
        Text(space, color = Aki.Mute, fontSize = 12.sp, modifier = Modifier.padding(start = 6.dp, end = 4.dp))
    }
}

@Composable
private fun Line(icon: String, title: String, sub: String?, tag: String?, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().height(if (sub != null) 58.dp else 48.dp).clip(RoundedCornerShape(12.dp)).clickable(onClick = onClick).padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LineIcon(icon, Aki.Mute, 17.dp)
        Column(Modifier.weight(1f).padding(start = 14.dp)) {
            Text(title, color = Aki.Ink, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (sub != null) Text(sub, color = Aki.Mute, fontSize = 12.sp, maxLines = 1)
        }
        if (tag != null) Text(tag, color = Aki.Mute, fontSize = 12.sp)
        Spacer(Modifier.width(4.dp))
    }
}

/** Google returns ["q",["a","b",...]]; DuckDuckGo's list type is the same shape. */
private fun fetchSuggestions(url: String): List<String> = runCatching {
    val c = URL(url).openConnection() as HttpURLConnection
    c.connectTimeout = 2500; c.readTimeout = 2500
    val text = c.inputStream.bufferedReader().use { it.readText() }
    c.disconnect()
    val a = JSONArray(text).getJSONArray(1)
    (0 until a.length()).map { a.getString(it) }.take(5)
}.getOrDefault(emptyList())
