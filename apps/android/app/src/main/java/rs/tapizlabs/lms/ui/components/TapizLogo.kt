package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * The 2026-07 Tapiz brand icon glyph (newicons/icon/tapiz-lms-icon.svg): a "T"
 * on a 48-unit grid — bar "M10,16 H38" stroke-width 9, stem "M24,6 V42"
 * stroke-width 9, with the bar split where the stem crosses it (a gap, not an
 * overlap) so the two strokes read as one interlocking mark rather than a
 * plus sign. Each bar segment is rounded only on its outer corners (radius
 * 4.5, the source stroke's round line-cap) and square on the inner/gap edge —
 * a plain [CornerRadius] on the whole rect would round the gap edge too and
 * read as two stubby wings instead of one bar with a notch.
 *
 * Drawn two-tone (ink bar + accent stem) when [tile] is true. When [tile] is
 * false (bare glyph, e.g. the About screen), drawn monochrome instead — both
 * bar and stem in [glyphColor] — matching the web `EcosystemLogoMark`'s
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
    val stemColor = if (tile) AppColors.primary else glyphColor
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

        fun barSegment(left: Float, right: Float, roundedOnRight: Boolean) = Path().apply {
            addRoundRect(
                RoundRect(
                    left = left * u, top = 11.5f * u,
                    right = right * u, bottom = 20.5f * u,
                    topLeftCornerRadius = if (roundedOnRight) CornerRadius.Zero else CornerRadius(4.5f * u, 4.5f * u),
                    bottomLeftCornerRadius = if (roundedOnRight) CornerRadius.Zero else CornerRadius(4.5f * u, 4.5f * u),
                    topRightCornerRadius = if (roundedOnRight) CornerRadius(4.5f * u, 4.5f * u) else CornerRadius.Zero,
                    bottomRightCornerRadius = if (roundedOnRight) CornerRadius(4.5f * u, 4.5f * u) else CornerRadius.Zero,
                ),
            )
        }

        // Bar (ink), split into its two segments either side of the stem's
        // gap (stem spans x 19.5..28.5): left segment rounded on its left
        // (outer) end, right segment rounded on its right (outer) end.
        drawPath(barSegment(left = 10f, right = 19.5f, roundedOnRight = false), color = barColor)
        drawPath(barSegment(left = 28.5f, right = 38f, roundedOnRight = true), color = barColor)

        // Stem (accent): x 19.5..28.5, y 6..42, rounded caps.
        drawRoundRect(
            color = stemColor,
            topLeft = Offset(19.5f * u, 6f * u),
            size = Size(9f * u, 36f * u),
            cornerRadius = CornerRadius(4.5f * u, 4.5f * u),
        )
    }
}
