package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * The canonical Tapiz LogoMark, geometry identical to the LMS app's
 * `TapizLogo` (and the web `LogoMark` in `@tapizlabs/ui`): a rounded tile
 * with the brand "T" drawn as two bars — a top bar and a centred stem — NOT
 * a typographic letter. Design grid is 64 units: tile rx 14, top bar
 * (14,14,36×10 r3), stem (27,14,10×36 r3). Admin variant colours: near-black
 * tile with a lime glyph (or a bare lime glyph when [tile] is false).
 */
@Composable
fun TapizLogo(
    size: Dp,
    modifier: Modifier = Modifier,
    tile: Boolean = true,
    glyphColor: Color = AppColors.hero,
    tileColor: Color = AppColors.pill,
) {
    val glyph = if (tile) AppColors.hero else glyphColor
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
