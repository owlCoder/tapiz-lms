package rs.tapizlabs.lms.ui.theme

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

// Palette aligned with Tapiz Boards (the shared reference across all three
// Tapiz Android apps): a soft navy-tinted dark canvas instead of pitch black,
// and the same cyan accent family. Keep values byte-for-byte in sync with
// `tapiz-boards`' TapizColors.kt when either changes.
val LightColors = TapizColors(
    isDark = false,
    canvasTop = Color(0xFFE8F4F8),
    canvasBottom = Color(0xFFEDF2F7),
    card = Color(0xFFFAFDFF),
    surfaceSolid = Color(0xFFF0F6FA),
    cardSubtle = Color(0xFFF4F8FC),
    stroke = Color(0xFFBFCFDE),
    shadow = Color(0x22638FAD),
    primary = Color(0xFF0891B2),
    primaryBright = Color(0xFF0E7490),
    onPrimary = Color.White,
    accentSoft = Color(0x200891B2),
    coral = Color(0xFFF26B5E),
    selectedDay = Color(0xFFB6E8F0),
    onSelectedDay = Color(0xFF0D1117),
    textPrimary = Color(0xFF0D1117),
    textSecondary = Color(0xFF374151),
    textMuted = Color(0xFF6B7A8D),
    mint = Color(0xFF059669),
)

val DarkColors = TapizColors(
    isDark = true,
    // Soft navy gradient instead of pitch black — matches Boards' calmer canvas.
    canvasTop = Color(0xFF0A0E14),
    canvasBottom = Color(0xFF0D1117),
    card = Color(0xFF161B24),
    surfaceSolid = Color(0xFF1C2333),
    cardSubtle = Color(0xFF131820),
    stroke = Color(0xFF2A3344),
    shadow = Color(0x661A1F2B),
    primary = Color(0xFF22D3EE),
    primaryBright = Color(0xFF67E8F9),
    onPrimary = Color(0xFF003344),
    accentSoft = Color(0x1A22D3EE),
    coral = Color(0xFFE0655A),
    selectedDay = Color(0xFF22D3EE),
    onSelectedDay = Color(0xFF003344),
    textPrimary = Color(0xFFF0F6FC),
    textSecondary = Color(0xFFB0BEC5),
    textMuted = Color(0xFF6B7A8D),
    mint = Color(0xFF34D399),
)

val LocalTapizColors = compositionLocalOf { LightColors }

/** Access the active semantic colour set. */
val AppColors: TapizColors
    @Composable @ReadOnlyComposable
    get() = LocalTapizColors.current
