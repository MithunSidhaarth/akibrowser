/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.AkiApp
import app.akibrowser.android.data.HomeStyle
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.data.Spaces
import app.akibrowser.android.widget.AkiWidget
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** What every home style needs. */
class HomeModel(val app: AkiApp, val ui: Ui, val onVoice: () -> Unit, val now: Long) {
    val store get() = app.store
    val space get() = store.currentSpace
    val focus get() = store.focusEndsAt > now
    /** Quick tabs of this space; while Focus lock runs, distracting ones are hidden. */
    val quick: List<QuickTab> get() = store.quickTabs[space].orEmpty().filter { !focus || !app.browser.isDistracting(it.url) }
    fun quickOf(s: String) = store.quickTabs[s].orEmpty()
    fun open(q: QuickTab) = app.browser.open(q.url, space)
    val greeting: String get() {
        val h = Calendar.getInstance().apply { timeInMillis = now }.get(Calendar.HOUR_OF_DAY)
        return when (h) { in 5..11 -> "Good morning"; in 12..16 -> "Good afternoon"; in 17..21 -> "Good evening"; else -> "Good night" }
    }
    val clock: String get() = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(now))
    val date: String get() = SimpleDateFormat("EEE d MMM", Locale.getDefault()).format(Date(now))
}

@Composable
fun Home(app: AkiApp, ui: Ui, onVoice: () -> Unit) {
    val now by produceState(System.currentTimeMillis()) { while (true) { value = System.currentTimeMillis(); delay(1000) } }
    val m = HomeModel(app, ui, onVoice, now)
    when (app.store.homeStyle) {
        HomeStyle.LITE -> HomeLite(m)
        HomeStyle.DOCK -> HomeDock(m)
        HomeStyle.ORB -> HomeOrb(m)
        HomeStyle.DAYLIGHT -> HomeDaylight(m)
        HomeStyle.SPACES -> HomeSpaces(m)
    }
}

// ---------- shared pieces ----------

private val darkGlow = Modifier.drawBehind {
    drawRect(Brush.radialGradient(listOf(Color(0x33FF7EB0), Color.Transparent), Offset(size.width / 2, -size.width * 0.25f), size.width * 0.9f))
    drawRect(Brush.radialGradient(listOf(Color(0x248D7BFF), Color.Transparent), Offset(size.width * 1.1f, size.height), size.width * 0.8f))
}

@Composable
private fun Screen(modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) =
    // The background fills the screen; the content keeps a phone-like width
    // so tablets and landscape don't stretch it into wide empty gaps.
    Box(modifier.fillMaxSize()) {
        Box(
            Modifier.align(Alignment.TopCenter).widthIn(max = 560.dp).fillMaxSize()
                .windowInsetsPadding(WindowInsets.statusBars).windowInsetsPadding(WindowInsets.navigationBars),
            content = content,
        )
    }

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun QuickGrid(m: HomeModel, light: Boolean = false) {
    val context = LocalContext.current
    val list = m.quick
    Column(verticalArrangement = Arrangement.spacedBy(22.dp)) {
        list.chunked(4).forEach { row ->
            Row(Modifier.fillMaxWidth()) {
                row.forEach { q ->
                    Column(
                        Modifier.weight(1f).clip(RoundedCornerShape(16.dp))
                            .combinedClickable(onClick = { m.open(q) }, onLongClick = {
                                m.store.setQuickTabs(m.space, m.quickOf(m.space).filter { it != q })
                                AkiWidget.refresh(context)
                                m.app.browser.toast = "Removed ${q.name}"
                            })
                            .padding(vertical = 4.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        SiteTile(q, 62.dp, Tile, light)
                        Spacer(Modifier.height(10.dp))
                        Text(q.name, color = if (light) Color(0xFF4A4552) else Color(0xFFCFC9DA), fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
                repeat(4 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
        if (list.isEmpty()) Text(
            if (m.focus) "Focus is on. Distracting quick tabs are hidden." else "No quick tabs in ${m.space} yet. Open a page and add it from the menu.",
            color = if (light) Aki.LightMute else Aki.Mute, fontSize = 14.sp,
        )
    }
}

@Composable
private fun SpacePills(m: HomeModel) {
    Row(Modifier.border(1.dp, Color(0x14FFFFFF), RoundedCornerShape(16.dp)).padding(4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Spaces.all.forEach { s ->
            val on = s == m.space
            Row(
                Modifier.height(36.dp).clip(RoundedCornerShape(12.dp)).then(if (on) Modifier.background(Color(0x17FFFFFF)) else Modifier)
                    .clickable { m.app.browser.switchSpace(s) }.padding(horizontal = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(6.dp).background(Aki.spaceColor(s), CircleShape))
                Text(s, color = if (on) Aki.Ink else Aki.Mute, fontSize = 13.sp, modifier = Modifier.padding(start = 8.dp))
            }
        }
    }
}

/** Shown on every style while Focus lock runs. */
@Composable
private fun FocusPill(m: HomeModel, light: Boolean = false) {
    if (!m.focus) return
    Row(
        Modifier.clip(RoundedCornerShape(14.dp)).border(1.dp, Aki.D2.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
            .clickable { m.ui.overlay = Overlay.MENU }.padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LineIcon("timer", Aki.D2, 16.dp)
        Text("Focus · " + fmt(m.store.focusEndsAt - m.now), color = if (light) Aki.LightInk else Aki.Ink, fontFamily = Aki.Mono, fontSize = 12.sp, modifier = Modifier.padding(start = 8.dp))
    }
}

// ---------- 1 · Lite ----------

@Composable
private fun HomeLite(m: HomeModel) = Screen(darkGlow) {
    Column(Modifier.padding(horizontal = 22.dp).padding(top = 28.dp), verticalArrangement = Arrangement.spacedBy(28.dp)) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            MonoLabel(m.date + " · " + m.clock)
            Text(m.greeting, color = Aki.Ink, fontSize = 32.sp, fontWeight = FontWeight.Medium, letterSpacing = (-0.8).sp)
            FocusPill(m)
        }
        QuickGrid(m)
        SpacePills(m)
    }
    Box(Modifier.align(Alignment.BottomCenter).padding(bottom = 16.dp)) { SearchBar(m.app, m.ui, "Search or type URL", false, m.onVoice) }
}

// ---------- 2 · Dock ----------

@Composable
private fun HomeDock(m: HomeModel) = Screen(Modifier.drawBehind {
    drawRect(Brush.radialGradient(listOf(Color(0x29FF7EB0), Color.Transparent), Offset(size.width / 2, size.height * 0.3f), size.width * 0.75f))
}) {
    Column(Modifier.align(Alignment.Center).padding(bottom = 180.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text(
            m.clock, fontSize = 96.sp, fontWeight = FontWeight.Light, letterSpacing = (-4).sp,
            style = TextStyle(brush = Brush.verticalGradient(listOf(Color.White, Color(0xFFD9C9F0)))),
        )
        // No block count here: a Home label has no room to name its source, and a
        // bare number reads as "ads blocked". The named count is in the shield sheet.
        MonoLabel(m.date)
        FocusPill(m)
    }
    Column(Modifier.align(Alignment.BottomCenter).padding(bottom = 16.dp)) {
        Row(
            Modifier.padding(horizontal = 16.dp).fillMaxWidth().glass(RoundedCornerShape(28.dp)).padding(12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            m.quick.take(5).forEach { q -> Box(Modifier.clip(RoundedCornerShape(18.dp)).clickable { m.open(q) }) { SiteTile(q, 56.dp, RoundedCornerShape(18.dp)) } }
        }
        Spacer(Modifier.height(16.dp))
        SearchBar(m.app, m.ui, "Search", false, m.onVoice)
    }
}

// ---------- 3 · Orb ----------

@Composable
private fun HomeOrb(m: HomeModel) = Screen {
    val t = rememberInfiniteTransition(label = "orb")
    val breathe by t.animateFloat(1f, 1.045f, infiniteRepeatable(tween(4200, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "b")
    val spin by t.animateFloat(0f, 360f, infiniteRepeatable(tween(60000)), label = "s")
    Column(Modifier.align(Alignment.Center).padding(bottom = 40.dp).padding(horizontal = 20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(24.dp)) {
    Canvas(Modifier.size(240.dp)) {
        val c = center
        drawCircle(Color(0x0DFFFFFF), size.minDimension / 2, c, style = Stroke(1.dp.toPx()))
        drawCircle(Color(0x14FFFFFF), size.minDimension * 0.367f, c, style = Stroke(1.dp.toPx()))
        // a small satellite on the inner ring
        val a = Math.toRadians(spin.toDouble())
        val r = size.minDimension * 0.367f
        drawCircle(Aki.D2, 2.5.dp.toPx(), Offset(c.x + (r * Math.cos(a)).toFloat(), c.y + (r * Math.sin(a)).toFloat()))
        val orb = 70.dp.toPx() * breathe
        drawCircle(Brush.radialGradient(listOf(Color(0x59FF7EB0), Color.Transparent), c, orb * 2.2f), orb * 2.2f, c)
        drawCircle(
            Brush.radialGradient(
                0f to Color(0xFFFFF3EE), 0.14f to Color(0xFFFFB39B), 0.48f to Aki.D2, 0.82f to Aki.D3, 1f to Color(0xFF5A49C9),
                center = Offset(c.x - orb * 0.32f, c.y - orb * 0.44f), radius = orb * 1.9f,
            ), orb, c,
        )
    }
        Box {
            Row(
                Modifier.fillMaxWidth().height(56.dp).glass(RoundedCornerShape(28.dp)).clickable { m.ui.searchInPlace = false; m.ui.overlay = Overlay.SEARCH }.padding(start = 20.dp, end = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                LineIcon("search", Aki.Mute, 18.dp)
                Text("Search or type URL", color = Aki.Faint, fontSize = 16.sp, modifier = Modifier.weight(1f).padding(start = 12.dp))
                IconBtn("mic", Aki.Mute, "Voice search", onClick = m.onVoice)
            }
            Box(Modifier.align(Alignment.BottomCenter).padding(horizontal = 26.dp).fillMaxWidth().height(1.dp).background(Aki.DawnH))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
            m.quick.take(4).forEach { q -> Box(Modifier.clip(CircleShape).clickable { m.open(q) }) { SiteTile(q, 52.dp, CircleShape) } }
        }
        FocusPill(m)
    }
    Row(Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(start = 22.dp, end = 12.dp, bottom = 16.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(6.dp).background(Aki.Green, CircleShape))
        MonoLabel("${m.store.blockedTotal} blocked · ${m.space}", modifier = Modifier.padding(start = 8.dp).weight(1f))
        TabCount(m.app.browser.tabs.size, Aki.Ink) { m.ui.overlay = Overlay.TABS }
        IconBtn("dots", Aki.Ink, "Menu") { m.ui.overlay = Overlay.MENU }
    }
}

// ---------- 4 · Daylight ----------

@Composable
private fun HomeDaylight(m: HomeModel) = Screen(Modifier.background(Aki.LightBg).drawBehind {
    drawRect(Brush.radialGradient(listOf(Color(0xFFFFE4DC), Color.Transparent), Offset(size.width, 0f), size.width * 1.1f))
    drawRect(Brush.radialGradient(listOf(Color(0xFFEBE3FF), Color.Transparent), Offset(0f, size.height), size.width * 1.1f))
}) {
    val last = m.app.history.list(m.space).firstOrNull()
    Column(Modifier.padding(horizontal = 22.dp).padding(top = 28.dp), verticalArrangement = Arrangement.spacedBy(28.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(24.dp), verticalAlignment = Alignment.CenterVertically) {
            Spaces.all.forEach { s ->
                val on = s == m.space
                Column(Modifier.clickable { m.app.browser.switchSpace(s) }) {
                    Text(s, color = if (on) Aki.LightInk else Color(0xFFB3ADBB), fontSize = 17.sp, fontWeight = FontWeight.Medium)
                    Spacer(Modifier.height(8.dp))
                    Box(Modifier.width(if (on) 40.dp else 0.dp).height(2.dp).background(Aki.DawnH))
                }
            }
            Spacer(Modifier.weight(1f))
            FocusPill(m, light = true)
        }
        QuickGrid(m, light = true)
        if (last != null) Row(
            Modifier.fillMaxWidth().glass(RoundedCornerShape(20.dp), light = true).clickable { m.app.browser.open(last.url, m.space) }.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(6.dp).background(Aki.D2, CircleShape))
            Column(Modifier.weight(1f).padding(start = 14.dp)) {
                MonoLabel("Continue", Aki.LightMute)
                Text(last.title.ifBlank { last.url }, color = Aki.LightInk, fontSize = 15.sp, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            LineIcon("forward", Aki.LightMute, 16.dp)
        }
    }
    Box(Modifier.align(Alignment.BottomCenter).padding(bottom = 16.dp)) { SearchBar(m.app, m.ui, "Search or type URL", true, m.onVoice) }
}

// ---------- 5 · Spaces ----------

@Composable
private fun HomeSpaces(m: HomeModel) = Screen {
    Column(Modifier.padding(horizontal = 16.dp).padding(top = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.padding(horizontal = 6.dp).padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            MonoLabel("Spaces · ${m.app.browser.tabs.count { !it.private }} tabs", modifier = Modifier.weight(1f))
            FocusPill(m)
        }
        Spaces.all.forEach { s ->
            val on = s == m.space
            val c = Aki.spaceColor(s)
            val icons = (if (on) m.quick else m.quickOf(s)).take(4)
            val last = m.app.browser.tabsIn(s).maxByOrNull { it.lastUsed }
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp))
                    .background(Brush.linearGradient(listOf(c.copy(alpha = if (on) 0.22f else 0.12f), Color(0x05FFFFFF)), end = Offset(900f, 700f)))
                    .border(1.dp, if (on) c.copy(alpha = 0.45f) else Color(0x17FFFFFF), RoundedCornerShape(26.dp))
                    .clickable { m.app.browser.switchSpace(s) }.padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(8.dp).background(c, CircleShape))
                    Text(s, color = Aki.Ink, fontSize = 22.sp, fontWeight = FontWeight.Medium, letterSpacing = (-0.4).sp, modifier = Modifier.padding(start = 10.dp).weight(1f))
                    Text("%02d".format(m.app.browser.tabsIn(s).size), color = Aki.Mute, fontFamily = Aki.Mono, fontSize = 11.sp)
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    icons.forEach { q -> Box(Modifier.clip(RoundedCornerShape(13.dp)).clickable { m.app.browser.open(q.url, s) }) { SiteTile(q, 40.dp, RoundedCornerShape(13.dp)) } }
                    Spacer(Modifier.weight(1f))
                    if (last != null) Text(last.title.ifBlank { last.host }, color = Aki.Mute, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.width(110.dp).clickable { m.app.browser.select(last) })
                }
            }
        }
    }
    Box(Modifier.align(Alignment.BottomCenter).padding(bottom = 16.dp)) { SearchBar(m.app, m.ui, "Search in ${m.space}", false, m.onVoice) }
}
