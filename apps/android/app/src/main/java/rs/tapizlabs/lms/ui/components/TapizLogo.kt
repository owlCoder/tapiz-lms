package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * The 2026-07-20 Tapiz LMS brand icon glyph: an "L" (for Learning) on a
 * 48-unit grid — ink bar is an L-shaped stroke path "M18,8 V34 H36"
 * (stroke-width 9, round caps/joins), with a short diagonal accent flick
 * "M30,14 L40,24" near the top-right corner. Replaces the previous
 * horizontal-bar-crossed-by-a-full-height-vertical-stem mark, which read as
 * a plus/cross at a glance — the L-shape and off-set diagonal accent don't
 * overlap the bar at all (see EcosystemLogoMark.tsx web source for the
 * canonical path data), so no gap/halo trick is needed here, unlike the
 * previous "T" glyph.
 *
 * Drawn two-tone (ink bar + accent flick) when [tile] is true. When [tile] is
 * false (bare glyph, e.g. the About screen), drawn monochrome instead — both
 * strokes in [glyphColor] — matching the web `EcosystemLogoMark`'s
 * `tone="mono"` convention for bare-glyph/info contexts.
 *
 * @param tile when true, also draws the rounded background tile behind the glyph.
 * @param mono when true and [tile] is false, draws both strokes in [glyphColor]
 *   instead of the two-tone ink+accent combination.
 */
@Composable
fun TapizLogo(
    size: Dp,
    modifier: Modifier = Modifier,
    tile: Boolean = true,
    mono: Boolean = false,
    glyphColor: Color = AppColors.primary,
) {
    val tileColor = AppColors.cardSubtle
    val barColor = if (!tile && mono) glyphColor else AppColors.textPrimary
    val accentColor = if (tile) AppColors.primary else glyphColor
    Canvas(modifier = modifier.size(size)) {
        val s = this.size.minDimension
        val u = s / 48f // scale: design is on a 48-unit grid

        if (tile) {
            drawRoundRect(
                color = tileColor,
                size = Size(s, s),
                cornerRadius = CornerRadius(11.5f * u, 11.5f * u),
            )
        }

        val strokeWidth = 9f * u
        val cap = StrokeCap.Round

        // Ink bar: "L" shape — vertical stroke down, then a foot kicking right.
        drawLine(color = barColor, start = Offset(18f * u, 8f * u), end = Offset(18f * u, 34f * u), strokeWidth = strokeWidth, cap = cap)
        drawLine(color = barColor, start = Offset(18f * u, 34f * u), end = Offset(36f * u, 34f * u), strokeWidth = strokeWidth, cap = cap)

        // Accent: short diagonal flick near the top-right corner.
        drawLine(color = accentColor, start = Offset(30f * u, 14f * u), end = Offset(40f * u, 24f * u), strokeWidth = strokeWidth, cap = cap)
    }
}
