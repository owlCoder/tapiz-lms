package site.tapiz.student.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors

/**
 * The canonical Tapiz **LMS** LogoMark from `@tapizlabs/ui` (variant="lms"):
 * a rounded tile with the brand "T" drawn as two bars — a top bar and a centred
 * stem — NOT a typographic letter. Geometry mirrors the web SVG (viewBox 64):
 * tile rx 14, top bar (14,14,36×10 r3), stem (27,14,10×36 r3).
 *
 * @param tile when true, draws the cyan rounded background tile with a white
 *   glyph (app/launcher style); when false, draws just the glyph in [glyphColor]
 *   (defaults to primary) for use on an existing surface.
 */
@Composable
fun TapizLogo(
    size: Dp,
    modifier: Modifier = Modifier,
    tile: Boolean = true,
    glyphColor: Color = AppColors.primary,
) {
    val tileColor = AppColors.primary
    val glyph = if (tile) Color.White else glyphColor
    Canvas(modifier = modifier.size(size)) {
        val s = this.size.minDimension
        val u = s / 64f // scale: design is on a 64-unit grid

        if (tile) {
            drawRoundRect(
                color = tileColor,
                size = Size(s, s),
                cornerRadius = CornerRadius(14f * u, 14f * u),
            )
        }
        // Top bar: x14 y14 w36 h10 r3.
        drawRoundRect(
            color = glyph,
            topLeft = Offset(14f * u, 14f * u),
            size = Size(36f * u, 10f * u),
            cornerRadius = CornerRadius(3f * u, 3f * u),
        )
        // Stem: x27 y14 w10 h36 r3.
        drawRoundRect(
            color = glyph,
            topLeft = Offset(27f * u, 14f * u),
            size = Size(10f * u, 36f * u),
            cornerRadius = CornerRadius(3f * u, 3f * u),
        )
    }
}
