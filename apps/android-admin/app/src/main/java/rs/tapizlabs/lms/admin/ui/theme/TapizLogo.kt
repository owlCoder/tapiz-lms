package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.sp

/**
 * The Tapiz Admin mark — the ecosystem "Niti" (threads) technique: a
 * horizontal ink bar crossed by an "A" accent thread (apex monogram),
 * consistent with the other Tapiz products' abstract cross-stroke glyphs
 * (LMS "T", Boards columns, Mail "M"). Replaces the old hexagon/diamond
 * "control boundary" mark. Source glyph (design grid 48 units): bar
 * "M8 24 H40", accent "M14,38 L24,10 L34,38".
 *
 * With [tile]=true (launcher/hero context): ink bar + halo (tile-colour) +
 * accent thread — the full duotone mark on a background tile. With
 * [tile]=false (About/profile/login bare-glyph context): a single
 * monochrome stroke in [glyphColor] for both bar and accent, matching the
 * web `EcosystemLogoMark`'s `tone="mono"` convention — but the accent
 * thread still punches a same-colour-as-[haloColor] halo gap where it
 * crosses the bar, otherwise the two same-coloured strokes visually fuse
 * into a blob right at the crossing instead of reading as two threads.
 */
@Composable
fun TapizLogo(
    size: Dp,
    modifier: Modifier = Modifier,
    tile: Boolean = true,
    glyphColor: Color = AppColors.hero,
    tileColor: Color = AppColors.pill,
    accentColor: Color = Color(0xFF6F9D33),
    haloColor: Color = AppColors.card,
) {
    Canvas(modifier = modifier.size(size)) {
        val s = this.size.minDimension
        val u = s / 48f // scale: design is on a 48-unit grid
        val strokeW = 9f * u

        if (tile) {
            drawRoundRect(
                color = tileColor,
                size = Size(s, s),
                cornerRadius = CornerRadius(11.5f * u, 11.5f * u),
            )
        }

        val bar = Path().apply {
            moveTo(8f * u, 24f * u)
            lineTo(40f * u, 24f * u)
        }
        val accent = Path().apply {
            moveTo(14f * u, 38f * u)
            lineTo(24f * u, 10f * u)
            lineTo(34f * u, 38f * u)
        }

        if (tile) {
            drawPath(bar, color = Color(0xFF221C30), style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(accent, color = tileColor, style = Stroke(width = 15f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(accent, color = accentColor, style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round))
        } else {
            drawPath(bar, color = glyphColor, style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(accent, color = haloColor, style = Stroke(width = 15f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(accent, color = glyphColor, style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
    }
}

/** Wordmark used alongside [TapizLogo] on auth/onboarding screens. */
@Composable
fun TapizAdminWordmark() {
    Text(
        "Admin",
        color = AppColors.textPrimary,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
    )
}
