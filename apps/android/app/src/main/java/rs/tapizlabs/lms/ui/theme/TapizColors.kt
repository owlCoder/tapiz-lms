package rs.tapizlabs.lms.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Semantic colour set that swaps between light and dark (pitch-black) themes.
 * Screens read colours via [AppColors] instead of fixed top-level vals, so the
 * whole UI reacts when the theme (or [TapizSkin]) changes.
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

/**
 * The primitive ramp a skin overrides. One instance per (skin, mode). Field
 * names map 1:1 onto the theme.css `--color-*` primitives that skins re-color.
 * Mirrors `tapiz-cloud-status/android`'s `SkinRamp` shape byte-for-byte.
 */
private data class SkinRamp(
    val isDark: Boolean,
    val ink100: Color,   // page / canvas top
    val ink200: Color,   // surface / canvas bottom + cards
    val ink300: Color,   // surface-muted (cardSubtle)
    val border: Color,   // subtle border (stroke)
    val borderHi: Color, // strong border (strokeStrong)
    val txt1: Color,     // text primary
    val txt2: Color,     // text secondary
    val txt3: Color,     // text muted
    val primary300: Color, // accent
    val primary400: Color, // accent hover / bright
) {
    /** Derive the semantic [TapizColors] the app consumes. */
    fun toColors(): TapizColors {
        val onPrimary = if (isDark) ink200 else Color.White
        val surfaceInverse = if (isDark) Color.White else txt1
        val textInverse = if (isDark) ink200 else Color.White
        return TapizColors(
            isDark = isDark,
            canvasTop = ink100,
            canvasBottom = ink200,
            card = ink200,
            surfaceSolid = ink300,
            cardSubtle = ink300,
            stroke = border,
            strokeStrong = borderHi,
            shadow = if (isDark) Color(0x66000000) else Color(0x14171321),
            primary = primary300,
            primaryBright = primary400,
            onPrimary = onPrimary,
            surfaceInverse = surfaceInverse,
            textInverse = textInverse,
            accentSoft = primary300.copy(alpha = if (isDark) 0.12f else 0.10f),
            coral = if (isDark) Coral.dark else Coral.light,
            // Calendar selected-day: dark = solid accent fill, light = a soft
            // accent-tinted card (mirrors the tint-lavender-over-card blend the
            // web design system uses for skin accents on light surfaces).
            selectedDay = if (isDark) primary300 else mix(ink200, primary300, 0.06f),
            onSelectedDay = if (isDark) ink200 else txt1,
            textPrimary = txt1,
            textSecondary = txt2,
            textMuted = txt3,
            mint = if (isDark) Mint.dark else Mint.light,
        )
    }
}

/** srgb linear-ish blend, `fraction` of [b] mixed into [a] (matches color-mix intent). */
private fun mix(a: Color, b: Color, fraction: Float): Color = Color(
    red = a.red + (b.red - a.red) * fraction,
    green = a.green + (b.green - a.green) * fraction,
    blue = a.blue + (b.blue - a.blue) * fraction,
    alpha = 1f,
)

// Status semantics (web `--color-warn`/`--color-good`) stay UNSKINNED on
// purpose — same rule as tapiz-cloud-status: danger/success keep their
// meaning under every skin.
private object Coral {
    val dark = Color(0xFFF24F63)
    val light = Color(0xFFCB3446)
}
private object Mint {
    val dark = Color(0xFF48A651)
    val light = Color(0xFF327338)
}

/** The 8 selectable skins, in the same order as web's `TAPIZ_SKIN_IDS`. */
enum class TapizSkin {
    DEFAULT, OCEAN, FOREST, ROSE, GRAPHITE, SAND, CRIMSON, AURORA;

    companion object {
        fun fromKey(key: String?): TapizSkin =
            entries.firstOrNull { it.name.equals(key, ignoreCase = true) } ?: DEFAULT
    }
}

// ---------------------------------------------------------------------------
// Ramps — dark + light per skin. Values copied verbatim from theme.css
// (`@theme` / `html:not(.dark)` for default; `html[data-skin=X]` blocks for the
// rest), same source `tapiz-cloud-status/android` ported from.
// ---------------------------------------------------------------------------

private val DefaultDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF110E1A), ink200 = Color(0xFF171321), ink300 = Color(0xFF1F1C2E),
    border = Color(0xFF2A2638), borderHi = Color(0xFF3D3950),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD1D0D3), txt3 = Color(0xFFA2A1A6),
    primary300 = Color(0xFFA989F5), primary400 = Color(0xFF9877E0),
)
private val DefaultLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF7F6F9), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFF2F1F5),
    border = Color(0xFFE8E7EB), borderHi = Color(0xFFD1D0D3),
    txt1 = Color(0xFF171321), txt2 = Color(0xFF45424D), txt3 = Color(0xFF74717A),
    primary300 = Color(0xFF7759C2), primary400 = Color(0xFF654AA8),
)

private val OceanDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF0D111C), ink200 = Color(0xFF121724), ink300 = Color(0xFF1A2030),
    border = Color(0xFF242B3C), borderHi = Color(0xFF3A4256),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD0D3DA), txt3 = Color(0xFFA0A6B2),
    primary300 = Color(0xFF7FB5F2), primary400 = Color(0xFF5D9BE6),
)
private val OceanLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF5F7FA), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFEEF2F7),
    border = Color(0xFFE2E8F0), borderHi = Color(0xFFCBD5E1),
    txt1 = Color(0xFF101725), txt2 = Color(0xFF414D61), txt3 = Color(0xFF6B7789),
    primary300 = Color(0xFF2F6AB6), primary400 = Color(0xFF265593),
)

private val ForestDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF0D130E), ink200 = Color(0xFF121A14), ink300 = Color(0xFF19231B),
    border = Color(0xFF223026), borderHi = Color(0xFF37493C),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD0D6D1), txt3 = Color(0xFFA0AAA2),
    primary300 = Color(0xFF7ED6A3), primary400 = Color(0xFF55C286),
)
private val ForestLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF5F8F5), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFEEF3EE),
    border = Color(0xFFE1E9E2), borderHi = Color(0xFFC9D5CB),
    txt1 = Color(0xFF121A14), txt2 = Color(0xFF414D43), txt3 = Color(0xFF6C786E),
    primary300 = Color(0xFF2B8A57), primary400 = Color(0xFF237047),
)

private val RoseDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF180E14), ink200 = Color(0xFF1F1319), ink300 = Color(0xFF291B22),
    border = Color(0xFF35252D), borderHi = Color(0xFF4D3A44),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD5CFD2), txt3 = Color(0xFFA89FA4),
    primary300 = Color(0xFFF290B8), primary400 = Color(0xFFE56F9F),
)
private val RoseLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF9F6F8), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFF4EEF1),
    border = Color(0xFFEAE1E6), borderHi = Color(0xFFD6C8CF),
    txt1 = Color(0xFF1C1218), txt2 = Color(0xFF4C4148), txt3 = Color(0xFF786F74),
    primary300 = Color(0xFFCC5382), primary400 = Color(0xFFAD446C),
)

private val GraphiteDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF0E0E11), ink200 = Color(0xFF141418), ink300 = Color(0xFF1C1C21),
    border = Color(0xFF26262C), borderHi = Color(0xFF3B3B44),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD2D2D5), txt3 = Color(0xFFA2A2A8),
    primary300 = Color(0xFFA8B3C2), primary400 = Color(0xFF8D99AB),
)
private val GraphiteLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF6F6F7), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFF0F0F2),
    border = Color(0xFFE4E4E7), borderHi = Color(0xFFCFCFD4),
    txt1 = Color(0xFF131316), txt2 = Color(0xFF434349), txt3 = Color(0xFF717178),
    primary300 = Color(0xFF5C687C), primary400 = Color(0xFF4B5565),
)

private val SandDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF17120D), ink200 = Color(0xFF1E1812), ink300 = Color(0xFF291F17),
    border = Color(0xFF362A1F), borderHi = Color(0xFF4F4030),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD6D1CB), txt3 = Color(0xFFA8A199),
    primary300 = Color(0xFFEDA87C), primary400 = Color(0xFFE18B55),
)
private val SandLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFFAF7F3), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFF5F0E9),
    border = Color(0xFFEBE3D7), borderHi = Color(0xFFD8CCBA),
    txt1 = Color(0xFF1C150E), txt2 = Color(0xFF4C443A), txt3 = Color(0xFF79726A),
    primary300 = Color(0xFFAB5C2E), primary400 = Color(0xFF8B4A26),
)

private val CrimsonDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF190E0F), ink200 = Color(0xFF201315), ink300 = Color(0xFF2B1A1D),
    border = Color(0xFF382427), borderHi = Color(0xFF513A3E),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD5CFD0), txt3 = Color(0xFFA89FA1),
    primary300 = Color(0xFFF28B8B), primary400 = Color(0xFFE86A6A),
)
private val CrimsonLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF9F6F6), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFF5EEEE),
    border = Color(0xFFEBE1E1), borderHi = Color(0xFFD6C8C8),
    txt1 = Color(0xFF1C1213), txt2 = Color(0xFF4C4142), txt3 = Color(0xFF786F71),
    primary300 = Color(0xFFB83B3B), primary400 = Color(0xFF973030),
)

private val AuroraDark = SkinRamp(
    isDark = true,
    ink100 = Color(0xFF0D1314), ink200 = Color(0xFF121A1B), ink300 = Color(0xFF192324),
    border = Color(0xFF223031), borderHi = Color(0xFF37494B),
    txt1 = Color(0xFFFFFFFF), txt2 = Color(0xFFD0D6D6), txt3 = Color(0xFFA0AAAA),
    primary300 = Color(0xFF6FD9C4), primary400 = Color(0xFF43C3AB),
)
private val AuroraLight = SkinRamp(
    isDark = false,
    ink100 = Color(0xFFF4F8F8), ink200 = Color(0xFFFFFFFF), ink300 = Color(0xFFECF3F2),
    border = Color(0xFFDFE9E8), borderHi = Color(0xFFC6D6D5),
    txt1 = Color(0xFF101A19), txt2 = Color(0xFF414D4C), txt3 = Color(0xFF6C7877),
    primary300 = Color(0xFF1B8A76), primary400 = Color(0xFF177061),
)

/** Resolve the semantic palette for a skin + mode. Single source of truth for the app's colors. */
fun colorsFor(skin: TapizSkin, isDark: Boolean): TapizColors {
    val ramp = when (skin) {
        TapizSkin.DEFAULT -> if (isDark) DefaultDark else DefaultLight
        TapizSkin.OCEAN -> if (isDark) OceanDark else OceanLight
        TapizSkin.FOREST -> if (isDark) ForestDark else ForestLight
        TapizSkin.ROSE -> if (isDark) RoseDark else RoseLight
        TapizSkin.GRAPHITE -> if (isDark) GraphiteDark else GraphiteLight
        TapizSkin.SAND -> if (isDark) SandDark else SandLight
        TapizSkin.CRIMSON -> if (isDark) CrimsonDark else CrimsonLight
        TapizSkin.AURORA -> if (isDark) AuroraDark else AuroraLight
    }
    return ramp.toColors()
}

/** Kept for call sites/back-compat with the pre-skin API — same shape `SkinPalettes.get` had. */
object SkinPalettes {
    fun get(skin: TapizSkin, dark: Boolean): TapizColors = colorsFor(skin, dark)
}

/** Swatch trio for a skin picker preview (surface / accent / signal), per mode. */
data class SkinSwatch(val surface: Color, val accent: Color, val signal: Color)

fun swatchFor(skin: TapizSkin, isDark: Boolean): SkinSwatch {
    val c = colorsFor(skin, isDark)
    return SkinSwatch(surface = c.card, accent = c.primary, signal = c.coral)
}

val DarkColors = colorsFor(TapizSkin.OCEAN, isDark = true)
val LightColors = colorsFor(TapizSkin.OCEAN, isDark = false)

val LocalTapizColors = compositionLocalOf { DarkColors }

/** Access the active semantic colour set. */
val AppColors: TapizColors
    @Composable @ReadOnlyComposable
    get() = LocalTapizColors.current
