/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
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
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.akibrowser.android.browser.hostOf
import app.akibrowser.android.data.QuickTab
import app.akibrowser.android.data.Spaces

object Aki {
    /**
     * Light/dark scheme and accent. The root (AkiRoot) sets these each frame
     * from the saved setting and the system scheme. They are Compose state, so
     * reading Bg/Ink/accentColor during composition repaints the whole UI the
     * moment the scheme or accent changes — no call site has to thread it.
     */
    var light by mutableStateOf(false)
    var accent by mutableStateOf(Accent.VIOLET)

    // Dawn brand colours (same in both schemes).
    val D1 = Color(0xFFFF9E7A)
    val D2 = Color(0xFFFF7EB0)
    val D3 = Color(0xFF8D7BFF)
    val Cyan = Color(0xFF59D0FF)
    val Green = Color(0xFF4ADE80)

    // Dark scheme.
    private val DarkBg = Color(0xFF0B0A10)
    private val DarkInk = Color(0xFFF3EFF8)
    private val DarkMute = Color(0xFFA59FB2)
    private val DarkFaint = Color(0xFF8D879A)
    private val DarkLine = Color(0x1AFFFFFF)

    // Light scheme.
    val LightBg = Color(0xFFFBFAF9)
    val LightInk = Color(0xFF1D1A22)
    val LightMute = Color(0xFF6B6575)
    private val LightFaint = Color(0xFF8A8494)
    private val LightLine = Color(0x14000000)

    // Scheme-aware tokens — read these, not the Dark*/Light* constants.
    val Bg: Color get() = if (light) LightBg else DarkBg
    val Ink: Color get() = if (light) LightInk else DarkInk
    val Mute: Color get() = if (light) LightMute else DarkMute
    val Faint: Color get() = if (light) LightFaint else DarkFaint
    val Line: Color get() = if (light) LightLine else DarkLine

    val Dawn = Brush.linearGradient(listOf(D1, D2, D3))
    val DawnH = Brush.horizontalGradient(listOf(D1, D2, D3))
    val Mono = FontFamily.Monospace

    /** The chosen accent as a solid colour, contrast-safe for the current scheme. */
    val accentColor: Color get() = accent.color(light)

    fun spaceColor(space: String) = when (space) { Spaces.JOB -> D1; Spaces.WORK -> D2; else -> D3 }
}

/** User-selectable accent. Same palette as desktop; Violet is the default. */
enum class Accent(val label: String) {
    VIOLET("Violet"), CORAL("Coral"), PINK("Pink"), CYAN("Cyan"), INK("Ink");

    /** Ink is the one accent that must flip with the scheme to stay legible. */
    fun color(light: Boolean): Color = when (this) {
        VIOLET -> Color(0xFF8D7BFF)
        CORAL -> Color(0xFFFF9E7A)
        PINK -> Color(0xFFFF7EB0)
        CYAN -> Color(0xFF59D0FF)
        INK -> if (light) Color(0xFF1D1A22) else Color(0xFFF3EFF8)
    }

    companion object {
        fun of(name: String?): Accent = Accent.entries.firstOrNull { it.name == name } ?: VIOLET
    }
}

/** Glass tile: faint top-lit fill and a hairline edge. No blur, so it costs nothing to draw. */
fun Modifier.glass(shape: Shape, light: Boolean = Aki.light): Modifier =
    if (light) this.clip(shape)
        .background(Brush.verticalGradient(listOf(Color.White, Color(0x99FFFFFF))))
        .border(1.dp, Color.White, shape)
    else this.clip(shape)
        .background(Brush.verticalGradient(listOf(Color(0x1AFFFFFF), Color(0x08FFFFFF))))
        .border(1.dp, Color(0x1AFFFFFF), shape)

/** Small mono caps label, e.g. "FRI 11 DEC". */
@Composable
fun MonoLabel(text: String, color: Color = Aki.Faint, modifier: Modifier = Modifier) =
    Text(text.uppercase(), color = color, fontFamily = Aki.Mono, fontSize = 11.sp, letterSpacing = 1.5.sp, modifier = modifier)

// ---------- line icons ----------

private val PATHS = mapOf(
    "mail" to "M3.5 6.5h17v11h-17zM4 7.5l8 5.5 8-5.5",
    "calendar" to "M4 5.5h16v14H4zM4 10h16M8.5 3.5v4M15.5 3.5v4",
    "code" to "M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13",
    "play" to "M3.5 7.5c0-1.5 1-2.5 2.5-2.5h12c1.5 0 2.5 1 2.5 2.5v9c0 1.5-1 2.5-2.5 2.5H6c-1.5 0-2.5-1-2.5-2.5zM10 9v6l5-3z",
    "message" to "M4.5 19.5l1.2-3.6A8 8 0 1 1 8.5 18.6zM9 9.5c0 3 2.5 5.5 5.5 5.5",
    "spark" to "M12 3.5l1.9 6.6 6.6 1.9-6.6 1.9L12 20.5l-1.9-6.6L3.5 12l6.6-1.9z",
    "doc" to "M6.5 3.5h8l4 4v13h-12zM14 3.5v4.5h4.5M9.5 12.5h6M9.5 16h4",
    "pin" to "M12 20.5s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0c0 4.9-6.5 10.5-6.5 10.5zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z",
    "briefcase" to "M3.5 8h17v11h-17zM9 8V5.5h6V8M3.5 13h17",
    "globe" to "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z",
    "search" to "M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.2-4.2",
    "mic" to "M9 6.5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5",
    "shield" to "M12 3.5 4.5 6.5v5.5c0 4.6 3.2 7.6 7.5 8.5 4.3-.9 7.5-3.9 7.5-8.5V6.5z",
    "dots" to "M12 5.5v.01M12 12v.01M12 18.5v.01",
    "plus" to "M12 5v14M5 12h14",
    "close" to "M6 6l12 12M18 6 6 18",
    "back" to "M15 18 9 12l6-6",
    "forward" to "m9 18 6-6-6-6",
    "reload" to "M20 12a8 8 0 1 1-2.3-5.6L20 8.5M20 4v4.5h-4.5",
    "share" to "M12 3.5v11M7.5 8 12 3.5 16.5 8M5 13.5v6h14v-6",
    "home" to "M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z",
    "settings" to "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
    "timer" to "M12 7.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 10.5v3.5l2 1.5M9.5 3.5h5",
    "mask" to "M3 12c3-5 15-5 18 0M6.5 13.5a2.5 2.5 0 1 0 5 0M12.5 13.5a2.5 2.5 0 1 0 5 0",
    "devices" to "M3.5 5.5h13v9h-13zM1.5 17.5h17M18.5 9h4v10.5h-4z",
    "tabs" to "M5 5h14v14H5z",
    "check" to "M5 12.5l4.5 4.5L19 7.5",
)

private val CACHE = HashMap<String, ImageVector>()

fun lineIcon(name: String): ImageVector = CACHE.getOrPut(name) {
    ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f).addPath(
        pathData = addPathNodes(PATHS[name] ?: PATHS.getValue("globe")),
        fill = null,
        stroke = SolidColor(Color.White),
        strokeLineWidth = 1.6f,
        strokeLineCap = StrokeCap.Round,
        strokeLineJoin = StrokeJoin.Round,
    ).build()
}

@Composable
fun LineIcon(name: String, tint: Color, size: Dp = 22.dp, modifier: Modifier = Modifier) =
    Icon(lineIcon(name), contentDescription = null, tint = tint, modifier = modifier.size(size))

/** Icon name and tints (dark-theme tint, light-theme tint) for a shortcut. */
data class SiteLook(val icon: String?, val tint: Color, val deep: Color)

fun siteLook(q: QuickTab): SiteLook {
    val h = hostOf(q.url)
    fun has(vararg k: String) = k.any { h.contains(it) }
    return when {
        has("mail.", "gmail", "outlook", "proton.me") -> SiteLook("mail", Color(0xFFFFB199), Color(0xFFE0603F))
        has("calendar") -> SiteLook("calendar", Color(0xFF9CC2FF), Color(0xFF3D6FE0))
        has("github", "gitlab", "bitbucket") -> SiteLook("code", Color(0xFFECE8F3), Color(0xFF5B5566))
        has("youtube", "netflix", "twitch") -> SiteLook("play", Color(0xFFFF8A9A), Color(0xFFD6304A))
        has("whatsapp", "telegram", "messenger", "slack", "discord") -> SiteLook("message", Color(0xFF7EE8AD), Color(0xFF1F9D5C))
        has("chatgpt", "claude", "gemini", "perplexity") -> SiteLook("spark", Color(0xFFC7B3FF), Color(0xFF6D5AE0))
        has("docs.", "notion", "drive.") -> SiteLook("doc", Color(0xFFFFA6D3), Color(0xFFD6488F))
        has("maps") -> SiteLook("pin", Color(0xFFFFD58A), Color(0xFFC9801C))
        has("linkedin", "indeed", "naukri") -> SiteLook("briefcase", Color(0xFF8CC8FF), Color(0xFF2F78C4))
        else -> SiteLook(null, Aki.Ink, Aki.LightInk)
    }
}

/** A shortcut's icon on a glass tile; unknown sites get a clean initial. */
@Composable
fun SiteTile(q: QuickTab, size: Dp, shape: Shape, light: Boolean = Aki.light, dim: Boolean = false) {
    val look = remember(q.url) { siteLook(q) }
    val tint = (if (light) look.deep else look.tint).copy(alpha = if (dim) 0.35f else 1f)
    Box(Modifier.size(size).glass(shape, light), contentAlignment = Alignment.Center) {
        if (look.icon != null) LineIcon(look.icon, tint, size * 0.42f)
        else Text(q.name.take(1).uppercase(), color = tint, fontSize = (size.value * 0.34f).sp, fontWeight = FontWeight.Medium)
    }
}

val Tile = RoundedCornerShape(20.dp)
