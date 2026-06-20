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
    val blobA: Color,
    val blobB: Color,
    val blobC: Color,
    val card: Color,
    val cardSubtle: Color,
    val navGlass: Color,      // opaque-ish fallback fill when blur is unavailable
    val navTint: Color,       // light tint layered over the real blur
    val stroke: Color,
    val shadow: Color,
    val primary: Color,
    val primaryBright: Color,
    val accentSoft: Color,
    val lime: Color,
    val coral: Color,
    val selectedDay: Color,   // calendar selected-day fill
    val onSelectedDay: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val mint: Color,
    val navActive: Color,     // active tab pill colour
)

val LightColors = TapizColors(
    isDark = false,
    canvasTop = Color(0xFFF3F5F1),
    canvasBottom = Color(0xFFEAF0EA),
    blobA = Color(0x5AB7E0C2),
    blobB = Color(0x4AD9E7CF),
    blobC = Color(0x40CFE3DA),
    card = Color(0xFFFFFFFF),
    cardSubtle = Color(0xFFE8ECEA),       // a touch darker so it reads against white cards
    navGlass = Color(0xFFFFFFFF),         // solid frosted nav bar
    navTint = Color(0x40FFFFFF),
    stroke = Color(0x1A000000),
    shadow = Color(0x1A1F2A24),
    primary = Color(0xFF13839C),          // slightly deeper cyan for stronger contrast
    primaryBright = Color(0xFF1EB5D4),
    accentSoft = Color(0x261496B3),       // more visible soft accent
    lime = Color(0xFFD4FF3A),
    coral = Color(0xFFF26B5E),
    selectedDay = Color(0xFF5EE7FF),   // light primary (primary-300), not lime
    onSelectedDay = Color(0xFF06303B),
    textPrimary = Color(0xFF11151E),
    textSecondary = Color(0xB311151E),
    textMuted = Color(0x8011151E),
    mint = Color(0xFF1F8A53),
    navActive = Color(0xFF1496B3),
)

val DarkColors = TapizColors(
    isDark = true,
    // Pitch black canvas.
    canvasTop = Color(0xFF000000),
    canvasBottom = Color(0xFF000000),
    blobA = Color(0x261EB5D4),
    blobB = Color(0x1A5EE7FF),
    blobC = Color(0x14D4FF3A),
    card = Color(0xFF121316),       // near-black elevated surface
    cardSubtle = Color(0xFF1A1C20),
    navGlass = Color(0xFF15171B),   // solid frosted nav bar
    navTint = Color(0x40000000),
    stroke = Color(0x1AFFFFFF),
    shadow = Color(0x66000000),
    // Moderated cyan — clearly visible on black but not glaring/electric.
    primary = Color(0xFF1FA3C0),
    primaryBright = Color(0xFF2BBBD8),
    accentSoft = Color(0x261FA3C0),
    lime = Color(0xFFBEE85C),
    coral = Color(0xFFE0655A),
    selectedDay = Color(0xFF1FA3C0),
    onSelectedDay = Color(0xFFFFFFFF),
    textPrimary = Color(0xFFF1F4F9),
    textSecondary = Color(0xB3F1F4F9),
    textMuted = Color(0x80F1F4F9),
    mint = Color(0xFF2BB673),
    navActive = Color(0xFF1FA3C0),
)

val LocalTapizColors = compositionLocalOf { LightColors }

/** Access the active semantic colour set. */
val AppColors: TapizColors
    @Composable @ReadOnlyComposable
    get() = LocalTapizColors.current
