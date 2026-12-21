/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.AkiApp
import app.akibrowser.android.browser.Tab
import app.akibrowser.android.browser.hostOf
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.data.Spaces

/**
 * The tab switcher, "Grouped by space" (docs/upgrade/design/features/android.html):
 * a Tabs / Private segmented control, then open tabs grouped under each space's
 * header, in a two-column grid. Private tabs live in their own view and say they
 * are forgotten when closed. Tabs that belong to no known space fall into the
 * first space, so none are ever hidden.
 *
 * Unverified on a device: real page thumbnails (captured per tab) — the grey
 * preview is a stand-in until capture lands; 48 dp targets and TalkBack order.
 */
@Composable
fun TabsScreen(app: AkiApp, ui: Ui) {
    val b = app.browser
    var showPrivate by remember { mutableStateOf(false) }
    val normal = b.tabs.filter { !it.private }
    val privateTabs = b.tabs.filter { it.private }
    val remote = app.handoff.remote

    fun groupOf(t: Tab) = if (t.space in Spaces.all) t.space else Spaces.all.first()
    val bySpace = Spaces.all.associateWith { s -> normal.filter { groupOf(it) == s }.sortedByDescending { it.lastUsed } }
    val newTab = {
        if (showPrivate) { b.open("about:blank", private = true); ui.searchInPlace = true } else { b.goHome(); ui.searchInPlace = false }
        ui.overlay = Overlay.SEARCH
    }

    Column(Modifier.fillMaxSize().background(Aki.Bg).windowInsetsPadding(WindowInsets.statusBars).windowInsetsPadding(WindowInsets.navigationBars)) {
        // Tabs | Private, with a + at the end. 36 dp segments, thumb-reachable.
        Row(Modifier.padding(start = 16.dp, end = 8.dp, top = 16.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Row(
                Modifier.weight(1f).widthIn(max = 420.dp).glass(RoundedCornerShape(16.dp)).padding(4.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Segment("Tabs", "Open tabs, ${normal.size}", !showPrivate, Modifier.weight(1f)) { showPrivate = false }
                Segment("Private", "Private tabs, ${privateTabs.size}", showPrivate, Modifier.weight(1f)) { showPrivate = true }
            }
            IconBtn("plus", Aki.Ink, if (showPrivate) "New private tab" else "New tab", 48.dp, newTab)
            Text(
                "Done", color = Aki.Mute, fontSize = 14.sp, textAlign = TextAlign.Center,
                modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { ui.overlay = null }
                    .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp).wrapContentHeight().padding(horizontal = 12.dp),
            )
        }

        LazyVerticalGrid(
            GridCells.Fixed(2), Modifier.weight(1f).padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(top = 4.dp, bottom = 20.dp),
        ) {
            if (showPrivate) {
                item(span = { GridItemSpan(2) }) { PrivateBanner() }
                if (privateTabs.isEmpty()) emptyState("No private tabs", "Open one from the + above. Private tabs are forgotten when you close them.")
                items(privateTabs, key = { it.id }) { t -> TabCard(t, t == b.current, b) { b.select(t); ui.overlay = null } }
            } else {
                if (normal.isEmpty() && remote.isEmpty()) emptyState("No open tabs", "Tabs you open appear here, grouped by space.")
                Spaces.all.forEach { s ->
                    val group = bySpace[s].orEmpty()
                    if (group.isNotEmpty()) {
                        item(span = { GridItemSpan(2) }) { GroupHeader(s, group.size) }
                        items(group, key = { it.id }) { t -> TabCard(t, t == b.current, b) { b.select(t); ui.overlay = null } }
                    }
                }
                if (remote.isNotEmpty()) {
                    item(span = { GridItemSpan(2) }) { MonoLabel("On your desktop", modifier = Modifier.padding(top = 12.dp)) }
                    items(remote.size) { i ->
                        val r = remote[i]
                        Row(
                            Modifier.fillMaxWidth().height(56.dp).glass(RoundedCornerShape(16.dp))
                                .clickable { b.open(r.url, r.space.ifBlank { Spaces.all.first() }); ui.overlay = null }.padding(horizontal = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            LineIcon("devices", Aki.Mute, 16.dp)
                            Text(r.title.ifBlank { hostOf(r.url) }, color = Aki.Ink, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(start = 10.dp))
                        }
                    }
                }
            }
        }
    }
}

/** One segment of the Tabs / Private control. [label] is its spoken name with the count. */
@Composable
private fun Segment(text: String, label: String, on: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Row(
        modifier.height(40.dp).clip(RoundedCornerShape(12.dp)).then(if (on) Modifier.background(Color(0x1FFFFFFF)) else Modifier)
            .clickable(onClick = onClick).semanticsLabel(label),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(text, color = if (on) Aki.Ink else Aki.Mute, fontSize = 14.sp, fontWeight = FontWeight.Medium)
    }
}

/** A space's heading above its tabs: dot, name, count. Marked as a heading for TalkBack. */
@Composable
private fun GroupHeader(space: String, count: Int) {
    Row(
        Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 2.dp).semantics { heading() },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(7.dp).background(Aki.spaceColor(space), CircleShape))
        Text(space, color = Aki.Ink, fontSize = 14.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(start = 8.dp))
        Text(if (count == 1) " · 1 tab" else " · $count tabs", color = Aki.Faint, fontSize = 12.sp, fontFamily = Aki.Mono)
    }
}

/** The private-tab banner: a quiet note on a Dawn night line, like the desktop one. */
@Composable
private fun PrivateBanner() {
    Column(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 4.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            LineIcon("mask", Aki.D3, 16.dp)
            Text("Private tabs are forgotten when you close them.", color = Aki.Mute, fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
        }
        Box(Modifier.padding(top = 8.dp).fillMaxWidth().height(1.dp).background(Brush.horizontalGradient(listOf(Aki.D2, Aki.D3))))
    }
}

/** The empty-state lines for a view with no tabs. */
private fun androidx.compose.foundation.lazy.grid.LazyGridScope.emptyState(title: String, body: String) {
    item(span = { GridItemSpan(2) }) {
        Column(Modifier.fillMaxWidth().padding(vertical = 40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(title, color = Aki.Ink, fontSize = 18.sp, fontWeight = FontWeight.Medium)
            Text(body, color = Aki.Mute, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
        }
    }
}

/** One tab tile: favicon, title, close, and a preview area (a stand-in until capture lands). */
@Composable
private fun TabCard(t: Tab, selected: Boolean, b: app.akibrowser.android.browser.Browser, onOpen: () -> Unit) {
    val c = Aki.spaceColor(t.space)
    val title = t.title.ifBlank { t.host.ifBlank { "New tab" } }
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Color(0x0EFFFFFF))
            .border(1.dp, if (selected) Aki.D2.copy(alpha = 0.7f) else Aki.Line, RoundedCornerShape(18.dp))
            .clickable(onClick = onOpen).semanticsLabel(title),
    ) {
        Row(Modifier.padding(start = 10.dp, end = 2.dp, top = 2.dp), verticalAlignment = Alignment.CenterVertically) {
            SiteTile(QuickTab(title, t.url), 20.dp, RoundedCornerShape(6.dp))
            Text(title, color = Aki.Ink, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f).padding(start = 8.dp))
            IconBtn("close", Aki.Mute, "Close $title", 36.dp) { b.close(t) }
        }
        Box(
            Modifier.padding(start = 6.dp, end = 6.dp, bottom = 6.dp).fillMaxWidth().height(112.dp).clip(RoundedCornerShape(12.dp))
                .background(Brush.linearGradient(listOf(c.copy(alpha = 0.18f), Color(0x08FFFFFF)))),
            contentAlignment = Alignment.BottomStart,
        ) {
            Text(t.host, color = Aki.Mute, fontSize = 11.sp, fontFamily = Aki.Mono, maxLines = 1, modifier = Modifier.padding(10.dp))
        }
    }
}
