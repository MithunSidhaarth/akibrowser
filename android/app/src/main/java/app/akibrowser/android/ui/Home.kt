/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import android.net.ConnectivityManager
import android.net.Network
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.AkiApp
import app.akibrowser.android.browser.Tab
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.data.Spaces
import kotlinx.coroutines.delay

/**
 * The home screen: "Today, with Resume" (docs/upgrade/design/features/android.html).
 * Built for one thumb, so nothing important sits at the top. Top to bottom: the
 * Dawn horizon, a Resume card for the last tab (only if one exists, never a
 * placeholder), the space chips, up to six of the sites you visit most (none
 * until there are any — no hard-coded defaults), a tracking-protection line,
 * then the search bar with the tab count and menu.
 *
 * Unverified on a device: Resume reading the last tab without a cold-start
 * delay, 48 dp targets and TalkBack order (the spec's "needs a build" list).
 */
@Composable
fun Home(app: AkiApp, ui: Ui, onVoice: () -> Unit) {
    val b = app.browser
    val space = app.store.currentSpace
    val focus = app.store.focusEndsAt > System.currentTimeMillis()
    val offline = rememberOffline()
    val resume = b.tabs.filter { !it.private }.maxByOrNull { it.lastUsed }
    val history = app.history.list(space)
    val shortcuts = homeShortcuts(history.map { it.url })
        .filter { !focus || !b.isDistracting(it) }
        .map { url -> QuickTab(history.first { it.url == url }.title.ifBlank { shortcutHost(url) }, url) }
    val topInset = WindowInsets.statusBars.getTop(LocalDensity.current).toFloat()

    Box(Modifier.fillMaxSize().background(Aki.Bg).horizon(topInset)) {
        Column(
            Modifier.align(Alignment.TopCenter).widthIn(max = 560.dp).fillMaxSize()
                .windowInsetsPadding(WindowInsets.statusBars).windowInsetsPadding(WindowInsets.navigationBars),
        ) {
            // Scrolls, so nothing is clipped at large font sizes.
            Column(
                Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp),
                verticalArrangement = Arrangement.spacedBy(20.dp),
            ) {
                // The horizon's room. Decorative only: nothing to reach up here.
                Spacer(Modifier.height(96.dp))
                FocusPill(app, ui)
                if (resume != null) ResumeCard(app, resume, offline)
                SpaceChips(app, ui, space)
                Shortcuts(app, shortcuts, space)
                ProtectionLine()
                Spacer(Modifier.height(4.dp))
            }
            SearchBar(app, ui, "Search or enter address", Aki.light, onVoice)
            Spacer(Modifier.height(12.dp))
        }
    }
}

/**
 * The Dawn horizon: a 200 dp radial glow from the top edge (coral 14 %, pink 6 %,
 * clear by 74 %) and a 1 dp Dawn line across the middle half of the width, just
 * under the status bar. Static, so it costs one draw.
 */
private fun Modifier.horizon(topInset: Float) = drawBehind {
    val w = size.width
    drawRect(
        Brush.radialGradient(
            0f to Aki.D1.copy(alpha = 0.14f), 0.4f to Aki.D2.copy(alpha = 0.06f), 0.74f to Color.Transparent,
            center = Offset(w / 2, 0f), radius = 200.dp.toPx(),
        ),
    )
    drawRect(
        Brush.horizontalGradient(listOf(Aki.D1, Aki.D2, Aki.D3), startX = w * 0.25f, endX = w * 0.75f),
        topLeft = Offset(w * 0.25f, topInset), size = Size(w * 0.5f, 1.dp.toPx()),
    )
}

/** The last tab, one tap away. Says so when the phone is offline instead of failing silently. */
@Composable
private fun ResumeCard(app: AkiApp, tab: Tab, offline: Boolean) {
    val title = tab.title.ifBlank { tab.host }
    Column(
        Modifier.fillMaxWidth().glass(RoundedCornerShape(18.dp))
            .clickable { app.browser.select(tab) }.semanticsLabel("Continue: $title")
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text("Continue where you left off", color = Aki.Faint, fontSize = 12.sp)
        Text(title, color = Aki.Ink, fontSize = 16.sp, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Text(
            if (offline) "No connection. This page may not load." else tab.host,
            color = Aki.Mute, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
        )
    }
}

/** One chip per space. Tapping one opens the tab switcher on that space. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SpaceChips(app: AkiApp, ui: Ui, current: String) {
    // FlowRow, not Row: at large font sizes the chips wrap instead of clipping.
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Spaces.all.forEach { s ->
            val on = s == current
            Row(
                Modifier.minimumInteractiveComponentSize().heightIn(min = 36.dp).clip(RoundedCornerShape(18.dp))
                    .border(1.dp, if (on) Aki.spaceColor(s).copy(alpha = 0.5f) else Aki.Line, RoundedCornerShape(18.dp))
                    .clickable { app.browser.switchSpace(s); ui.overlay = Overlay.TABS }
                    .semanticsLabel("$s space")
                    .padding(horizontal = 14.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(6.dp).background(Aki.spaceColor(s), CircleShape))
                Text(s, color = if (on) Aki.Ink else Aki.Mute, fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
            }
        }
    }
}

/** Up to six sites you visit most, or a plain line saying where they will come from. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Shortcuts(app: AkiApp, list: List<QuickTab>, space: String) {
    if (list.isEmpty()) {
        Text("Sites you visit appear here. Open a few and they stay one tap away.", color = Aki.Mute, fontSize = 14.sp)
        return
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        list.forEach { q ->
            Column(
                Modifier.width(72.dp).clip(RoundedCornerShape(14.dp))
                    .clickable { app.browser.open(q.url, space) }.semanticsLabel(q.name)
                    .padding(vertical = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                SiteTile(q, 48.dp, RoundedCornerShape(14.dp))
                Spacer(Modifier.height(6.dp))
                Text(q.name, color = Color(0xFFCFC9DA), fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

/** States that protection is on. No number: a bare count would read as "ads blocked". */
@Composable
private fun ProtectionLine() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        LineIcon("shield", Aki.Green, 16.dp)
        Text("Tracking protection is on", color = Aki.Mute, fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
    }
}

/** Shown while Focus lock runs. Ticks once a second only while it is on. */
@Composable
private fun FocusPill(app: AkiApp, ui: Ui) {
    val ends = app.store.focusEndsAt
    val now by produceState(System.currentTimeMillis(), ends) {
        while (value < ends) { delay(1000); value = System.currentTimeMillis() }
    }
    if (ends <= now) return
    Row(
        Modifier.clip(RoundedCornerShape(14.dp)).border(1.dp, Aki.D2.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
            .clickable { ui.overlay = Overlay.MENU }.padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LineIcon("timer", Aki.D2, 16.dp)
        Text("Focus · " + fmt(ends - now), color = Aki.Ink, fontFamily = Aki.Mono, fontSize = 12.sp, modifier = Modifier.padding(start = 8.dp))
    }
}

/** True while the phone has no network. Event-driven, so it costs nothing while idle. */
@Composable
private fun rememberOffline(): Boolean {
    val context = LocalContext.current
    var offline by remember { mutableStateOf(false) }
    DisposableEffect(Unit) {
        val cm = context.getSystemService(ConnectivityManager::class.java)
        offline = runCatching { cm?.activeNetwork == null }.getOrDefault(false)
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { offline = false }
            override fun onLost(network: Network) { offline = true }
        }
        runCatching { cm?.registerDefaultNetworkCallback(cb) }
        onDispose { runCatching { cm?.unregisterNetworkCallback(cb) } }
    }
    return offline
}
