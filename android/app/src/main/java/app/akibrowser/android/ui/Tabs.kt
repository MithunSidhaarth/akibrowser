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
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.AkiApp
import app.akibrowser.android.browser.Tab
import app.akibrowser.android.browser.hostOf
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.data.Spaces

/** Tabs of one space, the space switcher, and tabs open on desktop (hand-off). */
@Composable
fun TabsScreen(app: AkiApp, ui: Ui) {
    val b = app.browser
    val space = app.store.currentSpace
    val list = b.tabsIn(space).sortedByDescending { it.lastUsed }
    val privateTabs = b.tabs.filter { it.private }
    val remote = app.handoff.remote

    Column(Modifier.fillMaxSize().background(Aki.Bg).windowInsetsPadding(WindowInsets.statusBars).windowInsetsPadding(WindowInsets.navigationBars)) {
        Row(Modifier.padding(start = 20.dp, end = 8.dp, top = 16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(space, color = Aki.Ink, fontSize = 26.sp, fontWeight = FontWeight.Medium, letterSpacing = (-0.5).sp, modifier = Modifier.weight(1f))
            if (list.isNotEmpty()) Text("Close all", color = Aki.Mute, fontSize = 14.sp, modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { b.closeAll(space) }.padding(12.dp))
        }
        Row(
            Modifier.padding(16.dp).fillMaxWidth().glass(RoundedCornerShape(16.dp)).padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Spaces.all.forEach { s ->
                val on = s == space
                Row(
                    Modifier.weight(1f).height(40.dp).clip(RoundedCornerShape(12.dp)).then(if (on) Modifier.background(Color(0x1FFFFFFF)) else Modifier)
                        .clickable { b.switchSpace(s) },
                    horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.size(7.dp).background(Aki.spaceColor(s), CircleShape))
                    Text(s, color = if (on) Aki.Ink else Aki.Mute, fontSize = 14.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(start = 7.dp))
                    Text(" " + b.tabsIn(s).size, color = Aki.Faint, fontSize = 11.sp, fontFamily = Aki.Mono)
                }
            }
        }
        LazyVerticalGrid(
            GridCells.Fixed(2), Modifier.weight(1f).padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(bottom = 16.dp),
        ) {
            if (list.isEmpty()) item(span = { GridItemSpan(2) }) {
                Text("No tabs open in $space.", color = Aki.Mute, fontSize = 14.sp, modifier = Modifier.padding(vertical = 24.dp, horizontal = 4.dp))
            }
            items(list, key = { it.id }) { t -> TabCard(t, t == b.current, onOpen = { b.select(t); ui.overlay = null }, onClose = { b.close(t) }) }
            if (privateTabs.isNotEmpty()) {
                item(span = { GridItemSpan(2) }) { MonoLabel("Private", modifier = Modifier.padding(top = 12.dp)) }
                items(privateTabs, key = { it.id }) { t -> TabCard(t, t == b.current, onOpen = { b.select(t); ui.overlay = null }, onClose = { b.close(t) }) }
            }
            if (remote.isNotEmpty()) {
                item(span = { GridItemSpan(2) }) { MonoLabel("On your desktop", modifier = Modifier.padding(top = 12.dp)) }
                items(remote.size) { i ->
                    val r = remote[i]
                    Row(
                        Modifier.fillMaxWidth().height(56.dp).glass(RoundedCornerShape(16.dp)).clickable { b.open(r.url, r.space.ifBlank { space }); ui.overlay = null }.padding(horizontal = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        LineIcon("devices", Aki.Mute, 16.dp)
                        Text(r.title.ifBlank { hostOf(r.url) }, color = Aki.Ink, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(start = 10.dp))
                    }
                }
            }
        }
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(52.dp).glass(RoundedCornerShape(17.dp)).clickable { ui.searchInPlace = true; b.open("about:blank", private = true); ui.overlay = Overlay.SEARCH },
                contentAlignment = Alignment.Center,
            ) { LineIcon("mask", Aki.Ink, 20.dp) }
            Spacer(Modifier.width(10.dp))
            Row(
                Modifier.weight(1f).height(52.dp).clip(RoundedCornerShape(17.dp)).background(Brush.linearGradient(listOf(Aki.D1, Aki.D2, Aki.D3)))
                    .clickable { b.goHome(); ui.searchInPlace = false; ui.overlay = Overlay.SEARCH },
                horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
            ) {
                LineIcon("plus", Color(0xFF1B1020), 18.dp)
                Text("New tab in $space", color = Color(0xFF1B1020), fontSize = 15.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(start = 8.dp))
            }
            Text("Done", color = Aki.Mute, fontSize = 14.sp, modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { ui.overlay = null }.padding(14.dp))
        }
    }
}

@Composable
private fun TabCard(t: Tab, selected: Boolean, onOpen: () -> Unit, onClose: () -> Unit) {
    val c = Aki.spaceColor(t.space)
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Color(0x0EFFFFFF))
            .border(1.dp, if (selected) Aki.D2.copy(alpha = 0.7f) else Aki.Line, RoundedCornerShape(18.dp)).clickable(onClick = onOpen),
    ) {
        Row(Modifier.padding(start = 10.dp, end = 2.dp, top = 2.dp), verticalAlignment = Alignment.CenterVertically) {
            SiteTile(QuickTab(t.title.ifBlank { t.host }, t.url), 20.dp, RoundedCornerShape(6.dp))
            Text(t.title.ifBlank { t.host.ifBlank { "New tab" } }, color = Aki.Ink, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f).padding(start = 8.dp))
            IconBtn("close", Aki.Mute, "Close tab", 36.dp, onClose)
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
