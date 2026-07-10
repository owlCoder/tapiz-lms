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
    /** Strong border — web's `--tapiz-border-strong`/`border-hi`; used on inputs, ghost buttons, and flat overlay panels where the subtle [stroke] reads too faint. */
    val strokeStrong: Color,
    val shadow: Color,
    val primary: Color,
    val primaryBright: Color,
    val onPrimary: Color,
    /** Web `--tapiz-bg-surface-inverse`/`--tapiz-text-inverse`: btn-primary's actual fill — ink on light, white on dark (not [primary]/purple). */
    val surfaceInverse: Color,
    val textInverse: Color,
    val accentSoft: Color,
    val coral: Color,
    val selectedDay: Color,   // calendar selected-day fill
    val onSelectedDay: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val mint: Color,
)

// 2.0 "Ink & Ember": near-black purple ink, purple primary, ember-orange signal.
// Byte-for-byte pulled from @tapizlabs/ui's tailwind-theme.css / theme.css —
// this is where LMS Android diverges from Tapiz Boards, which still runs the
// old cyan palette (see the design-language note in ../../../CLAUDE.md).
val LightColors = TapizColors(
    isDark = false,
    canvasTop = Color(0xFFF7F6F9),
    canvasBottom = Color(0xFFF2F1F5),
    card = Color(0xFFFFFFFF),
    surfaceSolid = Color(0xFFF2F1F5),
    cardSubtle = Color(0xFFF2F1F5),
    stroke = Color(0xFFE8E7EB),
    strokeStrong = Color(0xFFD1D0D3),
    shadow = Color(0x14171321),
    primary = Color(0xFF7759C2),
    primaryBright = Color(0xFF654AA8),
    onPrimary = Color.White,
    surfaceInverse = Color(0xFF171321),
    textInverse = Color(0xFFFFFFFF),
    accentSoft = Color(0x1A7759C2),
    coral = Color(0xFFE24329),
    selectedDay = Color(0xFFF3EFFC),
    onSelectedDay = Color(0xFF171321),
    textPrimary = Color(0xFF171321),
    textSecondary = Color(0xFF45424D),
    textMuted = Color(0xFF74717A),
    mint = Color(0xFF327338),
)

val DarkColors = TapizColors(
    isDark = true,
    canvasTop = Color(0xFF110E1A),
    canvasBottom = Color(0xFF110E1A),
    card = Color(0xFF171321),
    surfaceSolid = Color(0xFF1F1C2E),
    cardSubtle = Color(0xFF1F1C2E),
    stroke = Color(0xFF2A2638),
    strokeStrong = Color(0xFF3D3950),
    shadow = Color(0x66000000),
    primary = Color(0xFFA989F5),
    primaryBright = Color(0xFF9877E0),
    onPrimary = Color(0xFF171321),
    surfaceInverse = Color(0xFFFFFFFF),
    textInverse = Color(0xFF171321),
    accentSoft = Color(0x1FA989F5),
    coral = Color(0xFFFC6D26),
    selectedDay = Color(0xFFA989F5),
    onSelectedDay = Color(0xFF171321),
    textPrimary = Color(0xFFFFFFFF),
    textSecondary = Color(0xFFD1D0D3),
    textMuted = Color(0xFFA2A1A6),
    mint = Color(0xFF48A651),
)

val LocalTapizColors = compositionLocalOf { LightColors }

/** Access the active semantic colour set. */
val AppColors: TapizColors
    @Composable @ReadOnlyComposable
    get() = LocalTapizColors.current
