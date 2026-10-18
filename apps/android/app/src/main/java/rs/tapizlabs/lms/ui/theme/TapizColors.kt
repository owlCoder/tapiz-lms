package rs.tapizlabs.lms.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/** Semantic counterparts of packages/ui/src/theme.css. Chrome is neutral; data keeps its accent. */
data class TapizColors(
    val isDark: Boolean,
    val canvasTop: Color,
    val canvasBottom: Color,
    val card: Color,
    val surfaceSolid: Color,
    val cardSubtle: Color,
    val stroke: Color,
    val strokeStrong: Color,
    val shadow: Color,
    val primary: Color,
    val link: Color,
    val primaryBright: Color,
    val onPrimary: Color,
    val surfaceInverse: Color,
    val textInverse: Color,
    val accentSoft: Color,
    val coral: Color,
    val selectedDay: Color,
    val onSelectedDay: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val mint: Color,
    val selectedSoft: Color,
    val warning: Color,
    val signal: Color,
)

// Kept only to read preferences from older installations. All legacy choices now resolve to the
// same LMS palette, matching web. Theme mode (system/light/dark) remains a user preference.
enum class TapizSkin {
    DEFAULT,
    OCEAN,
    FOREST,
    ROSE,
    GRAPHITE,
    SAND,
    CRIMSON,
    AURORA;

    companion object {
        fun fromKey(key: String?): TapizSkin =
            entries.firstOrNull { it.name.equals(key, true) } ?: DEFAULT
    }
}

private fun palette(dark: Boolean): TapizColors {
    val canvas = Color(if (dark) 0xFF0C0C0E else 0xFFF7F7F8)
    val card = Color(if (dark) 0xFF121214 else 0xFFFFFFFF)
    val muted = Color(if (dark) 0xFF19191C else 0xFFF0F0F2)
    val text = Color(if (dark) 0xFFFFFFFF else 0xFF18181B)
    val accent = Color(if (dark) 0xFF7FB5F2 else 0xFF2F6AB6)
    val selected = text.copy(alpha = if (dark) 0.10f else 0.06f)
    return TapizColors(
        isDark = dark,
        canvasTop = canvas,
        canvasBottom = canvas,
        card = card,
        surfaceSolid = muted,
        cardSubtle = muted,
        stroke = Color(if (dark) 0xFF242428 else 0xFFE4E4E7),
        strokeStrong = Color(if (dark) 0xFF36363C else 0xFFD4D4D8),
        shadow = Color(if (dark) 0x24000000 else 0x0C101725),
        primary = text,
        link = accent,
        primaryBright = Color(if (dark) 0xFFD4D4D8 else 0xFF3F3F46),
        onPrimary = if (dark) canvas else Color.White,
        surfaceInverse = text,
        textInverse = if (dark) canvas else Color.White,
        accentSoft = selected,
        coral = Color(if (dark) 0xFFF24F63 else 0xFFCB3446),
        selectedDay = selected,
        onSelectedDay = text,
        textPrimary = text,
        textSecondary = Color(if (dark) 0xFFD4D4D8 else 0xFF52525B),
        textMuted = Color(if (dark) 0xFFA1A1AA else 0xFF71717A),
        mint = Color(if (dark) 0xFF48A651 else 0xFF327338),
        selectedSoft = selected,
        warning = Color(if (dark) 0xFFFFB800 else 0xFF996800),
        signal = Color(if (dark) 0xFF17B3A3 else 0xFF0F9184),
    )
}

@Suppress("UNUSED_PARAMETER")
fun colorsFor(skin: TapizSkin, isDark: Boolean): TapizColors = palette(isDark)

object SkinPalettes {
    fun get(skin: TapizSkin, dark: Boolean): TapizColors = colorsFor(skin, dark)
}

val DarkColors = palette(true)
val LightColors = palette(false)
val LocalTapizColors = compositionLocalOf { DarkColors }
val AppColors: TapizColors
    @Composable @ReadOnlyComposable get() = LocalTapizColors.current
