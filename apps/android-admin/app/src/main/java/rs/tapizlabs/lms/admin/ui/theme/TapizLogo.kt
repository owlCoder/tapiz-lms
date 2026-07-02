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
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.cos
import kotlin.math.sin

/**
 * The Tapiz Admin mark — deliberately its own identity, not the ecosystem
 * `LogoMark` "T" used by the other Tapiz products: a hexagon "control
 * boundary" (admin/system-perimeter connotation) with a diamond "node" pulse
 * at its centre, the two connected by a short vertical stem — reads as a
 * single control point inside a guarded perimeter. Design grid is 64 units,
 * hexagon inradius 22 centred at (32,32), stem height 10, node half-size 6.
 * Admin variant colours: near-black tile with an emerald glyph (or a bare
 * emerald glyph when [tile] is false).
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
        val center = Offset(32f * u, 32f * u)

        if (tile) {
            drawRoundRect(
                color = tileColor,
                size = Size(s, s),
                cornerRadius = CornerRadius(14f * u, 14f * u),
            )
        }

        // Hexagon control-boundary: flat-top hexagon, inradius 22, stroke only.
        val hexRadius = 22f * u
        val hexPath = Path().apply {
            for (i in 0 until 6) {
                val angleDeg = -90.0 + i * 60.0
                val angleRad = Math.toRadians(angleDeg)
                val point = Offset(
                    center.x + hexRadius * cos(angleRad).toFloat(),
                    center.y + hexRadius * sin(angleRad).toFloat(),
                )
                if (i == 0) moveTo(point.x, point.y) else lineTo(point.x, point.y)
            }
            close()
        }
        drawPath(
            path = hexPath,
            color = glyph,
            style = Stroke(width = 5f * u, cap = StrokeCap.Round, join = StrokeJoin.Round),
        )

        // Stem: short vertical bar from the top hex edge down to the node.
        drawRoundRect(
            color = glyph,
            topLeft = Offset(29f * u, 14f * u),
            size = Size(6f * u, 12f * u),
            cornerRadius = CornerRadius(3f * u, 3f * u),
        )

        // Node: filled diamond pulse at the hexagon's centre.
        val nodeHalf = 8f * u
        val nodePath = Path().apply {
            moveTo(center.x, center.y - nodeHalf)
            lineTo(center.x + nodeHalf, center.y)
            lineTo(center.x, center.y + nodeHalf)
            lineTo(center.x - nodeHalf, center.y)
            close()
        }
        drawPath(path = nodePath, color = glyph)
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
