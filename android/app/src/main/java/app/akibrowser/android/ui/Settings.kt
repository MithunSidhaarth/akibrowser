/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.AkiApp
import app.akibrowser.android.adblock.label
import app.akibrowser.android.adblock.trackerTotalLine
import app.akibrowser.android.data.HomeStyle
import app.akibrowser.android.data.SearchEngine
import app.akibrowser.android.data.SiteRule
import app.akibrowser.android.data.Spaces

@Composable
fun SettingsScreen(app: AkiApp, ui: Ui) {
    val s = app.store
    Column(
        Modifier.fillMaxSize().background(Aki.Bg).windowInsetsPadding(WindowInsets.statusBars).windowInsetsPadding(WindowInsets.navigationBars).imePadding()
            .verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Settings", color = Aki.Ink, fontSize = 26.sp, fontWeight = FontWeight.Medium, letterSpacing = (-0.5).sp, modifier = Modifier.weight(1f))
            Text("Done", color = Aki.D2, fontSize = 15.sp, modifier = Modifier.clip(RoundedCornerShape(10.dp)).clickable { ui.overlay = null }.padding(12.dp))
        }

        Group("Home style") {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                HomeStyle.entries.forEach { h -> StyleCard(h, h == s.homeStyle) { s.setHomeStyle(h) } }
            }
        }

        Group("Search") {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SearchEngine.entries.forEach { e -> Chip(e.label, e == s.engine) { s.setEngine(e) } }
            }
            Toggle("Suggestions while typing", s.suggestions) { s.setSuggestions(it) }
        }

        Group("Spaces") {
            Toggle("Switch spaces by themselves", s.autoSpaces) { s.setAutoSpaces(it) }
            Hint("Work during work hours, Home the rest of the time. Sites below always open in their space. Each space keeps its own logins and history.")
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 8.dp)) {
                Text("Work hours", color = Aki.Ink, fontSize = 15.sp, modifier = Modifier.weight(1f))
                Stepper("%02d:00".format(s.workStart)) { d -> s.setWorkHours((s.workStart + d + 24) % 24, s.workEnd) }
                Text("to", color = Aki.Mute, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 8.dp))
                Stepper("%02d:00".format(s.workEnd)) { d -> s.setWorkHours(s.workStart, (s.workEnd + d + 24) % 24) }
            }
            Toggle("Weekdays only", s.workWeekdaysOnly) { s.setWorkWeekdaysOnly(it) }
            Spacer(Modifier.height(8.dp))
            s.siteRules.forEach { r ->
                Row(Modifier.fillMaxWidth().height(44.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(r.host, color = Aki.Ink, fontSize = 14.sp, fontFamily = Aki.Mono, modifier = Modifier.weight(1f))
                    Box(Modifier.size(6.dp).background(Aki.spaceColor(r.space), CircleShape))
                    Text(r.space, color = Aki.Mute, fontSize = 13.sp, modifier = Modifier.padding(start = 6.dp))
                    IconBtn("close", Aki.Faint, "Remove rule", 40.dp) { s.setRules(s.siteRules.filter { it != r }) }
                }
            }
            var host by remember { mutableStateOf("") }
            var space by remember { mutableStateOf(Spaces.JOB) }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Field(host, "site.com", Modifier.weight(1f)) { host = it }
                Spaces.all.forEach { sp -> Chip(sp.take(1), sp == space) { space = sp } }
                Chip("Add", false) {
                    val h = host.trim().lowercase().removePrefix("https://").removePrefix("http://").removePrefix("www.").substringBefore('/')
                    if (h.contains('.')) { s.setRules(s.siteRules.filter { it.host != h } + SiteRule(h, space)); host = "" }
                }
            }
        }

        Group("Focus lock") {
            Hint("While the focus timer runs, these sites won't open and their quick tabs are hidden.")
            var text by remember { mutableStateOf(s.distracting.joinToString(", ")) }
            Field(text, "youtube.com, x.com", Modifier.fillMaxWidth(), single = false) {
                text = it
                s.setDistracting(it.split(',', ' ', '\n').map { x -> x.trim().lowercase() }.filter { x -> x.contains('.') })
            }
        }

        Group("Privacy") {
            Row(verticalAlignment = Alignment.CenterVertically) {
                LineIcon("shield", Aki.Green, 18.dp)
                Text("Strict tracking protection is always on", color = Aki.Ink, fontSize = 15.sp, modifier = Modifier.padding(start = 10.dp))
            }
            // Says what is running, not what it catches: the count is Gecko's tracking protection only.
            Hint(app.adBlocker.status.label() + ". " + trackerTotalLine(s.blockedTotal))
            if (app.adBlocker.fromFallback) Hint("Installed from addons.mozilla.org, not the bundled copy.")
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Spaces.all.forEach { sp -> Chip("Clear $sp history", false) { app.history.clear(sp); app.browser.toast = "$sp history cleared" } }
            }
        }

        Group("Hand-off with desktop") {
            Hint("Your phone tabs show up in desktop Aki's spaces and the other way round. Use the same sync address and pairing code on both.")
            var url by remember { mutableStateOf(s.handoffUrl) }
            var code by remember { mutableStateOf(s.handoffCode) }
            Field(url, "https://sync.example.com", Modifier.fillMaxWidth()) { url = it }
            Spacer(Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(code, "Pairing code (6+ characters)", Modifier.weight(1f)) { code = it }
                Chip("Save", false) { s.setHandoff(url, code); app.handoff.refresh(); app.handoff.tabsChanged() }
            }
            Hint(app.handoff.status)
        }

        Group("About") {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Chip("Replay welcome", false) { ui.overlay = null; s.setWelcomed(false) }
            }
            Spacer(Modifier.height(8.dp))
            Hint("Aki for Android. Built on GeckoView, Mozilla's engine. Based on Zen Browser.")
        }
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun Group(title: String, content: @Composable ColumnScope.() -> Unit) {
    Spacer(Modifier.height(22.dp))
    MonoLabel(title)
    Spacer(Modifier.height(10.dp))
    Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(20.dp)).padding(16.dp), content = content)
}

@Composable
private fun Hint(text: String) = Text(text, color = Aki.Mute, fontSize = 13.sp, lineHeight = 18.sp, modifier = Modifier.padding(vertical = 4.dp))

@Composable
private fun Toggle(label: String, on: Boolean, onChange: (Boolean) -> Unit) {
    val x by animateDpAsState(if (on) 20.dp else 2.dp, tween(180), label = "t")
    Row(Modifier.fillMaxWidth().height(48.dp).clickable { onChange(!on) }, verticalAlignment = Alignment.CenterVertically) {
        Text(label, color = Aki.Ink, fontSize = 15.sp, modifier = Modifier.weight(1f))
        Box(
            Modifier.size(44.dp, 26.dp).clip(CircleShape)
                .then(if (on) Modifier.background(Aki.DawnH) else Modifier.background(Color(0x1FFFFFFF))),
        ) { Box(Modifier.offset(x = x, y = 2.dp).size(22.dp).background(Color.White, CircleShape)) }
    }
}

@Composable
private fun Stepper(value: String, onStep: (Int) -> Unit) {
    Row(Modifier.border(1.dp, Aki.Line, RoundedCornerShape(12.dp)), verticalAlignment = Alignment.CenterVertically) {
        Text("–", color = Aki.Mute, fontSize = 16.sp, modifier = Modifier.clickable { onStep(-1) }.padding(horizontal = 10.dp, vertical = 8.dp))
        Text(value, color = Aki.Ink, fontFamily = Aki.Mono, fontSize = 13.sp)
        Text("+", color = Aki.Mute, fontSize = 16.sp, modifier = Modifier.clickable { onStep(1) }.padding(horizontal = 10.dp, vertical = 8.dp))
    }
}

@Composable
private fun Field(value: String, placeholder: String, modifier: Modifier, single: Boolean = true, onChange: (String) -> Unit) {
    BasicTextField(
        value, onChange, singleLine = single,
        textStyle = TextStyle(color = Aki.Ink, fontSize = 14.sp),
        cursorBrush = SolidColor(Aki.D2),
        modifier = modifier.clip(RoundedCornerShape(12.dp)).background(Color(0x40000000)).border(1.dp, Aki.Line, RoundedCornerShape(12.dp)).padding(12.dp),
        decorationBox = { inner -> if (value.isEmpty()) Text(placeholder, color = Aki.Faint, fontSize = 14.sp); inner() },
    )
}

/** A small preview of each home style. */
@Composable
private fun StyleCard(h: HomeStyle, on: Boolean, onClick: () -> Unit) {
    val light = h == HomeStyle.DAYLIGHT
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clip(RoundedCornerShape(14.dp)).clickable(onClick = onClick)) {
        Box(
            Modifier.size(72.dp, 120.dp).clip(RoundedCornerShape(14.dp)).background(if (light) Aki.LightBg else Color(0xFF14121B))
                .border(if (on) 2.dp else 1.dp, if (on) Aki.D2 else Aki.Line, RoundedCornerShape(14.dp)).padding(8.dp),
        ) {
            val dot = if (light) Color(0x33000000) else Color(0x33FFFFFF)
            when (h) {
                HomeStyle.LITE, HomeStyle.DAYLIGHT -> Column(verticalArrangement = Arrangement.spacedBy(5.dp), modifier = Modifier.padding(top = 14.dp)) {
                    repeat(2) { Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) { repeat(4) { Box(Modifier.size(10.dp).background(dot, RoundedCornerShape(3.dp))) } } }
                }
                HomeStyle.DOCK -> Column(Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) {
                    Spacer(Modifier.height(22.dp)); Text("21:22", color = Aki.Ink, fontSize = 13.sp, fontWeight = FontWeight.Light)
                    Spacer(Modifier.weight(1f)); Box(Modifier.fillMaxWidth().height(12.dp).background(dot, RoundedCornerShape(4.dp)))
                }
                HomeStyle.ORB -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(26.dp).offset(y = (-14).dp).background(Aki.Dawn, CircleShape))
                }
                HomeStyle.SPACES -> Column(verticalArrangement = Arrangement.spacedBy(5.dp), modifier = Modifier.padding(top = 10.dp)) {
                    listOf(Aki.D1, Aki.D2, Aki.D3).forEach { c -> Box(Modifier.fillMaxWidth().height(18.dp).background(c.copy(alpha = 0.25f), RoundedCornerShape(5.dp))) }
                }
            }
            Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(8.dp).border(1.dp, dot, RoundedCornerShape(4.dp)))
        }
        Text(h.label, color = if (on) Aki.Ink else Aki.Mute, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp))
    }
}
