package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color

/**
 * Semantic colour set for Tapiz Admin, on **Brand 2.0 "Ink & Ember"**. The token
 * *field names* are unchanged from the app's 1.x set (so every screen that reads
 * [AppColors] keeps compiling), but their meaning now maps to the ecosystem 2.0
 * language: near-black purple ink surfaces, a purple primary accent, an
 * ember-orange signal, and rounded soft-elevation surfaces. Values are ported
 * 1:1 from `tapiz-design-system/src/theme.css` (the `@theme` / `html:not(.dark)`
 * base = the "default" skin, and each `html[data-skin=X]` / `html:not(.dark)[data-skin=X]`
 * block = a skin).
 *
 * Screens read colours via [AppColors] (never fixed top-level vals), so the whole
 * UI reacts when the theme *or* the selected [AdminSkin] changes.
 *
 * Field → 2.0 semantic mapping:
 * - [canvas] = page (ink-100), [card] = surface (ink-200), [cardAlt]/[mintTint] = muted (ink-300).
 * - [primary]/[hero]/[variant] = primary accent (primary-300), [accentOnSurface] = WCAG-legible
 *   accent for text/icons drawn on a [card] (primary-300 on dark, a deeper primary on light).
 * - [onHero] = foreground on a [hero] fill (accent-contrast).
 * - [accent] = ember signal (signal-400) — sparing data-viz / featured highlights.
 * - [glow] = subtle primary-tinted colour the mesh background orbs rise into.
 * - [danger] stays unskinned (status colour), matching the web.
 */
data class AdminColors(
    val isDark: Boolean,
    val canvas: Color,
    /** Primary-tinted colour the mesh glow orbs rise into (see AdminBackground). */
    val glow: Color,
    val mintTint: Color,
    val card: Color,
    val cardAlt: Color,
    val primary: Color,
    /** Accent fill for filled button/badge backgrounds — see [accentOnSurface] for the
     *  foreground (icon/text on a card) use case. */
    val hero: Color,
    /** Text/icon colour on top of a [hero] fill (accent-contrast). */
    val onHero: Color,
    /** Web `btn-primary` fill — ink on light, white on dark (not [hero]/purple). */
    val surfaceInverse: Color,
    /** Text/icon colour on top of a [surfaceInverse] fill. */
    val textInverse: Color,
    /** Accent for icons/text drawn directly on [card]/[canvas] (WCAG-legible in both themes). */
    val accentOnSurface: Color,
    val variant: Color,
    /** Sparing ember-signal accent (data-viz highlights, featured cards). */
    val accent: Color,
    val pill: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textOnDark: Color,
    val textOnDarkSecondary: Color,
    val danger: Color,
    val border: Color,
)

/** The 8 ecosystem skins (mirrors `TAPIZ_SKIN_IDS` in tapiz-design-system/src/skins.ts). */
enum class AdminSkin { Default, Ocean, Forest, Rose, Graphite, Sand, Crimson, Aurora }

/**
 * Builds the semantic colour set for a given [skin] + light/dark mode. Values are
 * the ported ink/primary/signal ramps from theme.css; `color-mix(...)` tints are
 * pre-resolved to static hex here.
 *
 * Status colours (danger/warn/good) stay unskinned — same hex across skins.
 */
fun adminColors(skin: AdminSkin, dark: Boolean): AdminColors {
    val r = skinRamp(skin, dark)
    return AdminColors(
        isDark = dark,
        canvas = r.ink100,
        glow = r.glow,
        mintTint = r.ink300,
        card = r.ink200,
        // bg-surface-raised: dark mixes ink300/ink400 (matches theme.css); light uses ink200.
        cardAlt = if (dark) mix(r.ink300, r.ink400, 0.7f) else r.ink200,
        primary = r.primary300,
        hero = r.primary300,
        // accent-contrast (matches theme.css --tapiz-accent-contrast / cloud-status onPrimary):
        // dark ink on dark-mode fills, white on light-mode fills.
        onHero = if (dark) r.ink200 else Color(0xFFFFFFFF),
        surfaceInverse = if (dark) Color(0xFFFFFFFF) else r.txt1,
        textInverse = if (dark) r.ink200 else Color(0xFFFFFFFF),
        // On a [card]: the raw primary-300 is legible on dark; light mode needs the deeper primary-500.
        accentOnSurface = if (dark) r.primary300 else r.primary500,
        variant = r.primary300,
        accent = r.signal400,
        pill = r.ink200,
        textPrimary = r.txt1,
        textSecondary = r.txt2,
        textOnDark = Color(0xFFFFFFFF),
        textOnDarkSecondary = r.txt2,
        danger = if (dark) Color(0xFFF24F63) else Color(0xFFCB3446),
        border = r.border,
    )
}

/** Convenience for the reference dark default skin (used to seed the CompositionLocal). */
val AdminDarkColors = adminColors(AdminSkin.Forest, dark = true)

/** Swatch trio for a skin-picker preview (surface / accent / signal), per mode. Mirrors
 *  cloud-status `swatchFor` + web `TAPIZ_SKINS.preview`. */
data class AdminSkinSwatch(val surface: Color, val accent: Color, val signal: Color)

fun swatchFor(skin: AdminSkin, dark: Boolean): AdminSkinSwatch {
    val c = adminColors(skin, dark)
    return AdminSkinSwatch(surface = c.card, accent = c.hero, signal = c.accent)
}

/** Raw primitive ramp for a skin+mode, ported from theme.css. */
private data class SkinRamp(
    val ink100: Color,
    val ink200: Color,
    val ink300: Color,
    val ink400: Color,
    val border: Color,
    val txt1: Color,
    val txt2: Color,
    val primary300: Color,
    val primary500: Color,
    val signal400: Color,
    val glow: Color,
)

private fun hex(v: Long) = Color(v or 0xFF000000L)

/** srgb blend, [fraction] of [b] mixed into [a] — matches theme.css color-mix intent. */
private fun mix(a: Color, b: Color, fraction: Float): Color = Color(
    red = a.red + (b.red - a.red) * fraction,
    green = a.green + (b.green - a.green) * fraction,
    blue = a.blue + (b.blue - a.blue) * fraction,
    alpha = 1f,
)

private fun skinRamp(skin: AdminSkin, dark: Boolean): SkinRamp = when (skin) {
    // default — Ink & Ember: near-black purple ink, purple accent, ember signal.
    AdminSkin.Default -> if (dark) SkinRamp(
        ink100 = hex(0x110e1a), ink200 = hex(0x171321), ink300 = hex(0x1f1c2e), ink400 = hex(0x2a2638), border = hex(0x2a2638),
        txt1 = hex(0xffffff), txt2 = hex(0xd1d0d3),
        primary300 = hex(0xa989f5), primary500 = hex(0x7759c2), signal400 = hex(0xfc6d26), glow = hex(0x1f1c2e),
    ) else SkinRamp(
        ink100 = hex(0xf7f6f9), ink200 = hex(0xffffff), ink300 = hex(0xf2f1f5), ink400 = hex(0xe8e7eb), border = hex(0xe8e7eb),
        txt1 = hex(0x171321), txt2 = hex(0x45424d),
        primary300 = hex(0x7759c2), primary500 = hex(0x533c8c), signal400 = hex(0xe24329), glow = hex(0xf3effc),
    )
    // ocean — deep blue ink, sky-blue accent, teal signal.
    AdminSkin.Ocean -> if (dark) SkinRamp(
        ink100 = hex(0x0d111c), ink200 = hex(0x121724), ink300 = hex(0x1a2030), ink400 = hex(0x242b3c), border = hex(0x242b3c),
        txt1 = hex(0xffffff), txt2 = hex(0xd0d3da),
        primary300 = hex(0x7fb5f2), primary500 = hex(0x3b7fd4), signal400 = hex(0x17b3a3), glow = hex(0x1a2030),
    ) else SkinRamp(
        ink100 = hex(0xf5f7fa), ink200 = hex(0xffffff), ink300 = hex(0xeef2f7), ink400 = hex(0xe2e8f0), border = hex(0xe2e8f0),
        txt1 = hex(0x101725), txt2 = hex(0x414d61),
        primary300 = hex(0x2f6ab6), primary500 = hex(0x1e4271), signal400 = hex(0x0f9184), glow = hex(0xeef4fb),
    )
    // forest — green-tinted ink, emerald accent, amber signal.
    AdminSkin.Forest -> if (dark) SkinRamp(
        ink100 = hex(0x0d130e), ink200 = hex(0x121a14), ink300 = hex(0x19231b), ink400 = hex(0x223026), border = hex(0x223026),
        txt1 = hex(0xffffff), txt2 = hex(0xd0d6d1),
        primary300 = hex(0x7ed6a3), primary500 = hex(0x35a468), signal400 = hex(0xf59e0b), glow = hex(0x19231b),
    ) else SkinRamp(
        ink100 = hex(0xf5f8f5), ink200 = hex(0xffffff), ink300 = hex(0xeef3ee), ink400 = hex(0xe1e9e2), border = hex(0xe1e9e2),
        txt1 = hex(0x121a14), txt2 = hex(0x414d43),
        primary300 = hex(0x2b8a57), primary500 = hex(0x1b5637), signal400 = hex(0xb45309), glow = hex(0xeef6f0),
    )
    // rose — warm plum ink, rose accent, gold signal.
    AdminSkin.Rose -> if (dark) SkinRamp(
        ink100 = hex(0x180e14), ink200 = hex(0x1f1319), ink300 = hex(0x291b22), ink400 = hex(0x35252d), border = hex(0x35252d),
        txt1 = hex(0xffffff), txt2 = hex(0xd5cfd2),
        primary300 = hex(0xf290b8), primary500 = hex(0xcc5382), signal400 = hex(0xe0a80c), glow = hex(0x291b22),
    ) else SkinRamp(
        ink100 = hex(0xf9f6f8), ink200 = hex(0xffffff), ink300 = hex(0xf4eef1), ink400 = hex(0xeae1e6), border = hex(0xeae1e6),
        txt1 = hex(0x1c1218), txt2 = hex(0x4c4148),
        primary300 = hex(0xcc5382), primary500 = hex(0x8e3758), signal400 = hex(0x854d0e), glow = hex(0xfbeef4),
    )
    // graphite — neutral gray ink, steel accent, ember signal.
    AdminSkin.Graphite -> if (dark) SkinRamp(
        ink100 = hex(0x0e0e11), ink200 = hex(0x141418), ink300 = hex(0x1c1c21), ink400 = hex(0x26262c), border = hex(0x26262c),
        txt1 = hex(0xffffff), txt2 = hex(0xd2d2d5),
        primary300 = hex(0xa8b3c2), primary500 = hex(0x6f7d92), signal400 = hex(0xfc6d26), glow = hex(0x1c1c21),
    ) else SkinRamp(
        ink100 = hex(0xf6f6f7), ink200 = hex(0xffffff), ink300 = hex(0xf0f0f2), ink400 = hex(0xe4e4e7), border = hex(0xe4e4e7),
        txt1 = hex(0x131316), txt2 = hex(0x434349),
        primary300 = hex(0x5c687c), primary500 = hex(0x3a424f), signal400 = hex(0xe24329), glow = hex(0xeef0f3),
    )
    // sand — warm desert ink, terracotta accent, teal signal.
    AdminSkin.Sand -> if (dark) SkinRamp(
        ink100 = hex(0x17120d), ink200 = hex(0x1e1812), ink300 = hex(0x291f17), ink400 = hex(0x362a1f), border = hex(0x362a1f),
        txt1 = hex(0xffffff), txt2 = hex(0xd6d1cb),
        primary300 = hex(0xeda87c), primary500 = hex(0xc96f38), signal400 = hex(0x14b8a6), glow = hex(0x291f17),
    ) else SkinRamp(
        ink100 = hex(0xfaf7f3), ink200 = hex(0xffffff), ink300 = hex(0xf5f0e9), ink400 = hex(0xebe3d7), border = hex(0xebe3d7),
        txt1 = hex(0x1c150e), txt2 = hex(0x4c443a),
        primary300 = hex(0xab5c2e), primary500 = hex(0x6b391e), signal400 = hex(0x0d9488), glow = hex(0xf7efe6),
    )
    // crimson — warm dark ink, ruby accent, gold signal.
    AdminSkin.Crimson -> if (dark) SkinRamp(
        ink100 = hex(0x190e0f), ink200 = hex(0x201315), ink300 = hex(0x2b1a1d), ink400 = hex(0x382427), border = hex(0x382427),
        txt1 = hex(0xffffff), txt2 = hex(0xd5cfd0),
        primary300 = hex(0xf28b8b), primary500 = hex(0xd24a4a), signal400 = hex(0xe0a80c), glow = hex(0x2b1a1d),
    ) else SkinRamp(
        ink100 = hex(0xf9f6f6), ink200 = hex(0xffffff), ink300 = hex(0xf5eeee), ink400 = hex(0xebe1e1), border = hex(0xebe1e1),
        txt1 = hex(0x1c1213), txt2 = hex(0x4c4142),
        primary300 = hex(0xb83b3b), primary500 = hex(0x742525), signal400 = hex(0x854d0e), glow = hex(0xfbeeee),
    )
    // aurora — blue-green ink, mint accent, violet signal.
    AdminSkin.Aurora -> if (dark) SkinRamp(
        ink100 = hex(0x0d1314), ink200 = hex(0x121a1b), ink300 = hex(0x192324), ink400 = hex(0x223031), border = hex(0x223031),
        txt1 = hex(0xffffff), txt2 = hex(0xd0d6d6),
        primary300 = hex(0x6fd9c4), primary500 = hex(0x21a58d), signal400 = hex(0x9d7bef), glow = hex(0x192324),
    ) else SkinRamp(
        ink100 = hex(0xf4f8f8), ink200 = hex(0xffffff), ink300 = hex(0xecf3f2), ink400 = hex(0xdfe9e8), border = hex(0xdfe9e8),
        txt1 = hex(0x101a19), txt2 = hex(0x414d4c),
        primary300 = hex(0x1b8a76), primary500 = hex(0x12564b), signal400 = hex(0x6a45c0), glow = hex(0xecf6f3),
    )
}

val LocalAdminColors = compositionLocalOf { AdminDarkColors }

/** Access the active semantic colour set. */
val AppColors: AdminColors
    @Composable @ReadOnlyComposable
    get() = LocalAdminColors.current
