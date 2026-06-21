package site.tapiz.student.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors

/**
 * Flat app canvas (Soft / iOS look): a calm neutral base with a very subtle
 * vertical gradient, plus two barely-there primary radial glows in opposite
 * corners. The glows are extremely low-alpha so they read as a faint brand tint
 * around the edges without becoming a "mesh blob" backdrop or hurting contrast.
 */
@Composable
fun GradientBackground(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val c = AppColors
    // Fade the light-theme edge glow out while the canvas darkens. Keeping one
    // drawing structure avoids a one-frame flash caused by swapping whole trees.
    val peak = animateFloatAsState(
        targetValue = if (c.isDark) 0f else 0.13f,
        animationSpec = site.tapiz.student.ui.theme.Motion.enterTween(site.tapiz.student.ui.theme.Motion.Slow),
        label = "backgroundGlow",
    ).value
    val glowStops = arrayOf(
        0.00f to c.primary.copy(alpha = peak),
        0.20f to c.primary.copy(alpha = peak * 0.62f),
        0.40f to c.primary.copy(alpha = peak * 0.34f),
        0.62f to c.primary.copy(alpha = peak * 0.15f),
        0.82f to c.primary.copy(alpha = peak * 0.05f),
        1.00f to Color.Transparent,
    )
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom)))
            .background(
                Brush.radialGradient(
                    colorStops = glowStops,
                    center = androidx.compose.ui.geometry.Offset(-200f, -200f),
                    radius = 2200f,
                )
            )
            .background(
                Brush.radialGradient(
                    colorStops = glowStops,
                    center = androidx.compose.ui.geometry.Offset(Float.POSITIVE_INFINITY, Float.POSITIVE_INFINITY),
                    radius = 2400f,
                )
            ),
    ) {
        content()
    }
}

/**
 * Content card in the Soft / iOS style: a solid rounded surface with a hairline
 * border and a soft, low elevation. Tappable cards get a light press-scale.
 */
@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(20.dp),
    strong: Boolean = false,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(20.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val press = if (onClick != null) Modifier.pressScale(0.98f) else Modifier
    val click = if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier

    Box(
        modifier = modifier
            .then(press)
            .shadow(elevation = if (strong) 4.dp else 2.dp, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.surfaceSolid)
            .border(1.dp, c.stroke, shape)
            .then(click)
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
    Box(
        modifier = modifier
            .clip(shape)
            .background(c.cardSubtle)
            .border(1.dp, c.stroke, shape),
        content = { content() },
    )
}
