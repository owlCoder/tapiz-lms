package site.tapiz.student.ui.theme

import androidx.compose.ui.graphics.Color

// ── Palette modeled 1:1 on the chosen reference (light healthtech UI) ─────────
// Very light warm/greenish canvas, soft blurred blobs behind it, crisp white
// rounded cards with soft diffuse shadows, BLACK primary surfaces/active states,
// and small green/coral accents for chips and highlights.

// Canvas — almost white with the faintest cool-green tint.
val CanvasTop = Color(0xFFF3F5F1)
val CanvasBottom = Color(0xFFEAF0EA)

// Soft background blobs (the blur source — gentle mint/sage, like the reference).
val BlobA = Color(0x5AB7E0C2)         // mint
val BlobB = Color(0x4AD9E7CF)         // pale sage
val BlobC = Color(0x40CFE3DA)         // soft teal-grey

// Cards / glass surfaces — mostly white, just slightly translucent.
val GlassFill = Color(0xF2FFFFFF)        // ~95% white card
val GlassFillStrong = Color(0xCCFFFFFF)  // frosted nav bar (lets blobs through)
val GlassFillSubtle = Color(0xFFF4F6F4)  // inputs / inner chips
val GlassStroke = Color(0x14000000)      // very faint card outline
val GlassHairline = Color(0x0F000000)
val ShadowColor = Color(0x1A1F2A24)      // soft green-grey drop shadow

// ── Tapiz brand (electric cyan + lime), from @tapizlabs/ui design tokens ──────
// Primary = electric cyan (primary-500/600). Active nav tab + primary buttons
// use this instead of black. Lime is the secondary highlight (selected day etc).
val Primary = Color(0xFF1496B3)       // primary-600 — solid primary surfaces
val PrimaryBright = Color(0xFF1EB5D4) // primary-500
val PrimaryDeep = Color(0xFF0E7088)   // primary-700 (pressed)
val Lime = Color(0xFFD4FF3A)          // brand lime (selected day / highlight)
val Coral = Color(0xFFF26B5E)         // coral (warnings / end-call)

// Near-black ink for text only (no longer used as the primary surface).
val Ink = Color(0xFF11151E)
val InkSoft = Color(0xFF1D2330)

// Accent now maps to the brand cyan (used by chips, links, icons).
val Accent = Primary
val AccentSoft = Color(0x1F1496B3)

// Text.
val TextPrimary = Color(0xFF11151E)
val TextSecondary = Color(0xB311151E)
val TextMuted = Color(0x8011151E)

// Status accents.
val Mint = Color(0xFF1F8A53)          // green "Active"
val Rose = Color(0xFFF26B5E)

// Back-compat aliases (older screens referenced these).
val IndigoLight = Accent
val Violet = Accent
