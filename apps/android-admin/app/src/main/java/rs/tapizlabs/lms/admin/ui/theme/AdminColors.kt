package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Semantic colour set for the Tapiz Admin "enterprise console" identity —
 * near-black canvas with a rising indigo glow, indigo/violet CTAs (`#6366F1`
 * dark / `#4F46E5` light — deliberate, authoritative admin-console tone,
 * distinct from both the cyan/lime used elsewhere in the Tapiz ecosystem
 * AND this app's own prior emerald-green iteration), dark cards, sparing
 * magenta + violet-cyan secondary accents. Screens read colours via
 * [AppColors] instead of fixed top-level vals, so the whole UI reacts when
 * the theme changes. Dark is the reference/primary theme; light is a derived
 * counterpart — [onHero] is white in both themes (indigo at both themes'
 * brightness levels doesn't give near-black text enough contrast to read
 * well). (Superseded neon-lime, then cyan, then emerald, on 2026-07-02.)
 */
data class AdminColors(
    val isDark: Boolean,
    val canvas: Color,
    /** Indigo tint the canvas glow gradient rises into (see AdminGlowBackground). */
    val glow: Color,
    val mintTint: Color,
    val card: Color,
    val cardAlt: Color,
    val primary: Color,
    /** Indigo CTA fill. Reserved for filled button/badge backgrounds — see [accentOnSurface]
     *  for the foreground (icon/text) use case, since [hero] itself is too low-contrast against
     *  a light card. */
    val hero: Color,
    /** Text/icon colour on top of [hero] — white in both themes; indigo at either
     *  theme's brightness doesn't give near-black text enough contrast to read well. */
    val onHero: Color,
    /** Accent colour for icons/text drawn directly on [card]/[canvas] (not on a [hero] fill).
     *  Same bright indigo as [hero] in dark mode (already high-contrast against the near-black
     *  card), but a darkened indigo shade in light mode — raw [hero] reads as washed-out on a
     *  white card. */
    val accentOnSurface: Color,
    val variant: Color,
    /** Sparing magenta accent (data-viz highlights, featured cards). */
    val accent: Color,
    val pill: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textOnDark: Color,
    val textOnDarkSecondary: Color,
    val danger: Color,
    val border: Color,
)

// Dark (reference theme): near-black canvas, dark cards, indigo CTAs.
val AdminDarkColors = AdminColors(
    isDark = true,
    canvas = Color(0xFF0A0A0F),
    glow = Color(0xFF1D1B3A),
    mintTint = Color(0xFF19182C),
    card = Color(0xFF15141F),
    cardAlt = Color(0xFF1E1D2E),
    primary = Color(0xFF6366F1),
    hero = Color(0xFF6366F1),
    // White reads more reliably here than near-black — #6366F1 is a mid-brightness
    // indigo, not bright enough for dark text to pop the way it would against a
    // lime/yellow hero (previous palette iteration).
    onHero = Color(0xFFFFFFFF),
    accentOnSurface = Color(0xFF818CF8),
    // Cyan-violet — a cool complement to the indigo hero.
    variant = Color(0xFF67E8F9),
    accent = Color(0xFFD946A0),
    pill = Color(0xFF15141F),
    textPrimary = Color(0xFFF3F2FA),
    textSecondary = Color(0xFF9C99B4),
    textOnDark = Color(0xFFFFFFFF),
    textOnDarkSecondary = Color(0xFFC2BFDA),
    danger = Color(0xFFF08B76),
    border = Color(0xFF29273D),
)

// Light: derived counterpart — cool off-white canvas, white cards, deeper indigo CTA.
val AdminLightColors = AdminColors(
    isDark = false,
    canvas = Color(0xFFF1F0F9),
    glow = Color(0xFFDBD9F7),
    mintTint = Color(0xFFE7E6F8),
    card = Color(0xFFFFFFFF),
    cardAlt = Color(0xFFF6F5FB),
    primary = Color(0xFF17152B),
    // Deeper indigo than dark mode's hero — light backgrounds need a darker fill to keep
    // sufficient contrast for white onHero text/icons (raw dark-mode #6366F1 fails against
    // white foreground text at this weight).
    hero = Color(0xFF4F46E5),
    onHero = Color(0xFFFFFFFF),
    // Darkened indigo — WCAG-legible on white, unlike the brighter hero indigo.
    accentOnSurface = Color(0xFF4338CA),
    // Deeper cyan-violet — the light-mode counterpart to dark's variant.
    variant = Color(0xFF0891B2),
    accent = Color(0xFFBE185D),
    pill = Color(0xFF17152B),
    textPrimary = Color(0xFF16152A),
    textSecondary = Color(0xFF6C6A85),
    textOnDark = Color(0xFFFFFFFF),
    textOnDarkSecondary = Color(0xFFD8D6EC),
    danger = Color(0xFFD9573F),
    border = Color(0xFFE2E0F0),
)

val LocalAdminColors = compositionLocalOf { AdminDarkColors }

/** Access the active semantic colour set. */
val AppColors: AdminColors
    @Composable @ReadOnlyComposable
    get() = LocalAdminColors.current
