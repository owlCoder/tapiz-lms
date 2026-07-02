package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Semantic colour set for the Tapiz Admin "dark fintech" identity — near-black
 * canvas with a rising olive-lime glow, neon-lime CTAs with near-black text,
 * dark cards, sparing magenta accent. Deliberately distinct from
 * `@tapizlabs/ui` (the shared web design system). Screens read colours via
 * [AppColors] instead of fixed top-level vals, so the whole UI reacts when
 * the theme changes. Dark is the reference/primary theme; light is a derived
 * counterpart.
 */
data class AdminColors(
    val isDark: Boolean,
    val canvas: Color,
    /** Olive-lime tint the canvas glow gradient rises into (see AdminGlowBackground). */
    val glow: Color,
    val mintTint: Color,
    val card: Color,
    val cardAlt: Color,
    val primary: Color,
    /** Neon-lime CTA fill. */
    val hero: Color,
    /** Text/icon colour on top of [hero] — always near-black for contrast. */
    val onHero: Color,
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

// Dark (reference theme): near-black canvas, dark cards, neon lime CTAs.
val AdminDarkColors = AdminColors(
    isDark = true,
    canvas = Color(0xFF0B0C07),
    glow = Color(0xFF32370F),
    mintTint = Color(0xFF1D1F12),
    card = Color(0xFF16170E),
    cardAlt = Color(0xFF1F2114),
    primary = Color(0xFFD9F62E),
    hero = Color(0xFFD9F62E),
    onHero = Color(0xFF101207),
    variant = Color(0xFFF2E85A),
    accent = Color(0xFFB3195B),
    pill = Color(0xFF16170E),
    textPrimary = Color(0xFFF4F5EE),
    textSecondary = Color(0xFF98998C),
    textOnDark = Color(0xFFFFFFFF),
    textOnDarkSecondary = Color(0xFFB9BAAE),
    danger = Color(0xFFF08B76),
    border = Color(0xFF262819),
)

// Light: derived counterpart — warm off-white canvas, white cards, same lime CTA.
val AdminLightColors = AdminColors(
    isDark = false,
    canvas = Color(0xFFF2F1EA),
    glow = Color(0xFFDDE7A0),
    mintTint = Color(0xFFEAEDD4),
    card = Color(0xFFFFFFFF),
    cardAlt = Color(0xFFF7F6F0),
    primary = Color(0xFF1A1C0E),
    hero = Color(0xFFD9F62E),
    onHero = Color(0xFF101207),
    variant = Color(0xFFF2E85A),
    accent = Color(0xFFB3195B),
    pill = Color(0xFF101207),
    textPrimary = Color(0xFF15170F),
    textSecondary = Color(0xFF6E7065),
    textOnDark = Color(0xFFFFFFFF),
    textOnDarkSecondary = Color(0xFFBFD0CC),
    danger = Color(0xFFD9573F),
    border = Color(0xFFE2E1D6),
)

val LocalAdminColors = compositionLocalOf { AdminDarkColors }

/** Access the active semantic colour set. */
val AppColors: AdminColors
    @Composable @ReadOnlyComposable
    get() = LocalAdminColors.current
