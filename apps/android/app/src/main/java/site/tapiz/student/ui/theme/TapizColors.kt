package site.tapiz.student.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Semantic colour set that swaps between light and dark (pitch-black) themes.
 * Screens read colours via [AppColors] instead of fixed top-level vals, so the
 * whole UI reacts when the theme changes.
 */
data class TapizColors(
    val isDark: Boolean,
    val canvasTop: Color,
    val canvasBottom: Color,
    val card: Color,
    val surfaceSolid: Color,
    val cardSubtle: Color,
    val stroke: Color,
    val shadow: Color,
    val primary: Color,
    val primaryBright: Color,
    val onPrimary: Color,
    val accentSoft: Color,
    val coral: Color,
    val selectedDay: Color,   // calendar selected-day fill
    val onSelectedDay: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val mint: Color,
)

val LightColors = TapizColors(
    isDark = false,
    // Neutral, very slightly cool grey (was faintly green) so the canvas reads
    // clean and lets the primary edge-glow provide the only colour cast.
    canvasTop = Color(0xFFF4F5F7),
    canvasBottom = Color(0xFFEDEFF2),
    card = Color(0xD9FFFFFF),
    surfaceSolid = Color(0xFFFFFFFF),
    cardSubtle = Color(0xBFE8ECEA),
    stroke = Color(0x100B1711),
    shadow = Color(0x1215221B),
    primary = Color(0xFF13839C),          // slightly deeper cyan for stronger contrast
    primaryBright = Color(0xFF1EB5D4),
    onPrimary = Color.White,
    accentSoft = Color(0x261496B3),       // more visible soft accent
    coral = Color(0xFFF26B5E),
    selectedDay = Color(0xFF5EE7FF),   // light primary (primary-300)
    onSelectedDay = Color(0xFF06303B),
    textPrimary = Color(0xFF11151E),
    textSecondary = Color(0xB311151E),
    textMuted = Color(0x8011151E),
    mint = Color(0xFF1F8A53),
)

val DarkColors = TapizColors(
    isDark = true,
    // Pitch black canvas.
    canvasTop = Color(0xFF000000),
    canvasBottom = Color(0xFF000000),
    card = Color(0xCC15171B),
    surfaceSolid = Color(0xFF15171B),
    cardSubtle = Color(0xB31D2025),
    stroke = Color(0x14FFFFFF),
    shadow = Color(0x59000000),
    // Moderated cyan — clearly visible on black but not glaring/electric.
    primary = Color(0xFF1FA3C0),
    primaryBright = Color(0xFF2BBBD8),
    onPrimary = Color.Black,
    accentSoft = Color(0x261FA3C0),
    coral = Color(0xFFE0655A),
    selectedDay = Color(0xFF1FA3C0),
    onSelectedDay = Color(0xFFFFFFFF),
    textPrimary = Color(0xFFF1F4F9),
    textSecondary = Color(0xB3F1F4F9),
    textMuted = Color(0x80F1F4F9),
    mint = Color(0xFF2BB673),
)

val LocalTapizColors = compositionLocalOf { LightColors }

/** Access the active semantic colour set. */
val AppColors: TapizColors
    @Composable @ReadOnlyComposable
    get() = LocalTapizColors.current
