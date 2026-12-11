/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import app.akibrowser.android.AkiApp
import app.akibrowser.android.browser.Browser
import app.akibrowser.android.browser.hostOf
import kotlinx.coroutines.launch
import org.mozilla.geckoview.GeckoView
import kotlin.math.roundToInt

/**
 * Peek: a long-pressed link opens in a floating glass sheet over the page.
 * Drag the handle down (or tap outside) to flick it away; "Open as tab" keeps it.
 */
@Composable
fun PeekSheet(app: AkiApp, p: Browser.Peek) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()
    val drag = remember(p) { Animatable(1400f) }
    LaunchedEffect(p) { drag.animateTo(0f, spring(dampingRatio = 0.85f, stiffness = 380f)) }
    val view = remember(p) { GeckoView(context).also { it.setSession(p.session) } }
    DisposableEffect(p) { onDispose { runCatching { if (view.session != null) view.releaseSession() } } }
    val dismiss: () -> Unit = { scope.launch { drag.animateTo(1600f, tween(200)); app.browser.closePeek() } }

    Box(Modifier.fillMaxSize()) {
        Box(
            Modifier.fillMaxSize().alpha((1f - drag.value / 1400f).coerceIn(0f, 1f)).background(Color(0xA6000000))
                .clickable(remember { MutableInteractionSource() }, null, onClick = dismiss),
        )
        Column(
            Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.statusBars).padding(top = 56.dp)
                .offset { IntOffset(0, drag.value.roundToInt()) }
                .padding(horizontal = 8.dp).fillMaxWidth().fillMaxHeight()
                .clip(RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .background(Color(0xFF15131C)).border(1.dp, Color(0x24FFFFFF), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp)),
        ) {
            // drag handle + title row: drag down to dismiss
            Column(
                Modifier.fillMaxWidth().pointerInput(p) {
                    detectVerticalDragGestures(
                        onDragEnd = { scope.launch { if (drag.value > 220f) dismiss() else drag.animateTo(0f, spring(stiffness = 500f)) } },
                        onVerticalDrag = { change, dy -> change.consume(); scope.launch { drag.snapTo((drag.value + dy).coerceAtLeast(0f)) } },
                    )
                }.padding(top = 10.dp),
            ) {
                Box(Modifier.align(Alignment.CenterHorizontally).size(36.dp, 4.dp).background(Color(0x40FFFFFF), CircleShape))
                Row(Modifier.padding(start = 18.dp, end = 8.dp, top = 8.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(p.title.ifBlank { "Loading…" }, color = Aki.Ink, fontSize = 15.sp, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(hostOf(p.url), color = Aki.Mute, fontSize = 12.sp, fontFamily = Aki.Mono, maxLines = 1)
                    }
                    IconBtn("share", Aki.Mute, "Copy link", 40.dp) { clipboard.setText(AnnotatedString(p.url)); app.browser.toast = "Link copied" }
                    Row(
                        Modifier.height(36.dp).clip(RoundedCornerShape(12.dp)).background(Aki.DawnH).clickable { runCatching { view.releaseSession() }; app.browser.pinPeek() }.padding(horizontal = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) { Text("Open as tab", color = Color(0xFF1B1020), fontSize = 13.sp, fontWeight = FontWeight.SemiBold) }
                }
                Box(Modifier.fillMaxWidth().height(2.dp)) {
                    if (p.progress in 1..99) Box(Modifier.fillMaxWidth(p.progress / 100f).height(2.dp).background(Aki.DawnH))
                }
            }
            AndroidView({ view }, Modifier.fillMaxWidth().weight(1f).windowInsetsPadding(WindowInsets.navigationBars))
            Spacer(Modifier.height(0.dp))
        }
    }
}
