package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Semantic colour set for Tapiz Admin. The primary/CTA accent
 * ([primary]/[hero]/[accentOnSurface]) now matches the shared Tapiz LMS/Boards
 * cyan (`#22D3EE` dark / `#0891B2` light) instead of the app's prior indigo —
 * same accent family as the rest of the Android ecosystem. Canvas/glow and the
 * secondary magenta/violet accents are unchanged (Admin keeps its own
 * near-black console backdrop). Screens read colours via [AppColors] instead
 * of fixed top-level vals, so the whole UI reacts when the theme changes.
 * (Superseded neon-lime, then cyan, then emerald, then indigo, back to cyan
 * on 2026-07-04 for the primary accent only.)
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

// Dark (reference theme): near-black canvas, dark cards, cyan CTAs.
val AdminDarkColors = AdminColors(
    isDark = true,
    canvas = Color(0xFF0A0A0F),
    glow = Color(0xFF1D1B3A),
    mintTint = Color(0xFF19182C),
    card = Color(0xFF15141F),
    cardAlt = Color(0xFF1E1D2E),
    primary = Color(0xFF22D3EE),
    hero = Color(0xFF22D3EE),
    // Dark ink reads more reliably here — #22D3EE is a bright cyan, high
    // enough contrast for dark text to pop (same recipe as Tapiz LMS/Boards).
    onHero = Color(0xFF003344),
    accentOnSurface = Color(0xFF67E8F9),
    // Cyan-violet — a cool complement to the cyan hero.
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

// Light: derived counterpart — cool off-white canvas, white cards, deeper cyan CTA.
val AdminLightColors = AdminColors(
    isDark = false,
    canvas = Color(0xFFF1F0F9),
    glow = Color(0xFFDBD9F7),
    mintTint = Color(0xFFE7E6F8),
    card = Color(0xFFFFFFFF),
    cardAlt = Color(0xFFF6F5FB),
    primary = Color(0xFF0891B2),
    // Deeper cyan than dark mode's hero — light backgrounds need a darker fill to keep
    // sufficient contrast for white onHero text/icons (same recipe as Tapiz LMS/Boards).
    hero = Color(0xFF0891B2),
    onHero = Color(0xFFFFFFFF),
    // Deeper cyan — WCAG-legible on white, unlike the brighter hero cyan.
    accentOnSurface = Color(0xFF0E7490),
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
