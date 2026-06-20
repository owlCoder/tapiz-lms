package site.tapiz.student.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors

/**
 * Light neutral canvas with a few soft tinted blobs behind translucent surfaces.
 */
@Composable
fun GradientBackground(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val c = AppColors
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom))),
    ) {
        Box(
            Modifier.fillMaxSize().background(
                Brush.radialGradient(listOf(c.blobA, Color.Transparent), center = Offset(120f, 200f), radius = 700f)
            )
        )
        Box(
            Modifier.fillMaxSize().background(
                Brush.radialGradient(listOf(c.blobB, Color.Transparent), center = Offset(1000f, 600f), radius = 800f)
            )
        )
        Box(
            Modifier.fillMaxSize().background(
                Brush.radialGradient(listOf(c.blobC, Color.Transparent), center = Offset(400f, 1800f), radius = 900f)
            )
        )
        content()
    }
}

/**
 * Translucent content card with a directional highlight and soft diffuse shadow.
 * Real-time blur is intentionally reserved for the floating nav bar so lists stay
 * smooth and Haze sources never nest.
 */
@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(22.dp),
    strong: Boolean = false,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(20.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val sheen = Brush.verticalGradient(
        listOf(
            Color.White.copy(alpha = if (c.isDark) 0.035f else 0.12f),
            Color.Transparent,
        )
    )
    val edge = if (c.isDark) {
        Brush.linearGradient(listOf(Color.White.copy(alpha = 0.11f), c.stroke, Color.Transparent))
    } else {
        Brush.linearGradient(listOf(Color.White.copy(alpha = 0.95f), c.stroke, Color.Transparent))
    }
    Box(
        modifier = modifier
            // Tappable cards get springy press feedback for an interactive feel.
            .then(if (onClick != null) Modifier.pressScale(0.98f) else Modifier)
            .shadow(elevation = 7.dp, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.card.copy(alpha = if (strong) 0.96f else c.card.alpha))
            .background(sheen)
            .then(if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier)
            .border(1.dp, edge, shape)
            .padding(contentPadding),
    ) {
        content()
    }
}

/** Subtle inner surface used for inputs / chips / ghost buttons. */
@Composable
fun GlassSurface(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(16.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val edge = Brush.linearGradient(
        listOf(
            Color.White.copy(alpha = if (c.isDark) 0.13f else 0.72f),
            c.stroke,
            Color.Transparent,
        )
    )
    Box(
        modifier = modifier
            .clip(shape)
            .background(c.cardSubtle)
            .border(1.dp, edge, shape),
        content = { content() },
    )
}
