package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Flat app canvas (Soft / iOS look): a calm neutral base with a very subtle
 * vertical gradient, plus two barely-there primary radial glows in opposite
 * corners. The glows are extremely low-alpha so they read as a faint brand tint
 * around the edges without becoming a "mesh blob" backdrop or hurting contrast.
 */
@Composable
fun GradientBackground(
    modifier: Modifier = Modifier,
    pulse: Boolean = false,
    content: @Composable () -> Unit,
) {
    val c = AppColors
    // Glow strengths mirror Tapiz Boards' GradientBackground: the cyan corner
    // glows stay visible in dark mode too (that's what keeps the dark canvas
    // reading as soft navy instead of pitch black). Animated so theme flips
    // glide; one drawing structure avoids a one-frame flash from tree swaps.
    val spec = rs.tapizlabs.lms.ui.theme.Motion.enterTween<Float>(rs.tapizlabs.lms.ui.theme.Motion.Slow)
    val baseTopGlow = if (c.isDark) 0.09f else 0.14f
    val baseBottomGlow = if (c.isDark) 0.05f else 0.10f
    // Optional slow "breathing" pulse for full-screen loading states (session
    // resolve on cold start) — off by default so every other screen keeps the
    // static glow.
    val pulseFactor = if (pulse) {
        val transition = rememberInfiniteTransition(label = "backgroundGlowPulse")
        transition.animateFloat(
            initialValue = 0.7f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(
                animation = tween(3600, easing = LinearEasing),
                repeatMode = RepeatMode.Reverse,
            ),
            label = "backgroundGlowPulseFactor",
        ).value
    } else {
        1f
    }
    val topGlow = animateFloatAsState(
        targetValue = baseTopGlow * pulseFactor,
        animationSpec = spec,
        label = "backgroundGlowTop",
    ).value
    val bottomGlow = animateFloatAsState(
        targetValue = baseBottomGlow * pulseFactor,
        animationSpec = spec,
        label = "backgroundGlowBottom",
    ).value
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom)))
            // Top-left radial glow (Boards geometry: tight radius, corner-anchored).
            .background(
                Brush.radialGradient(
                    colors = listOf(c.primary.copy(alpha = topGlow), Color.Transparent),
                    center = androidx.compose.ui.geometry.Offset(0f, 0f),
                    radius = 700f,
                )
            )
            // Bottom-right radial glow.
            .background(
                Brush.radialGradient(
                    colors = listOf(c.primary.copy(alpha = bottomGlow), Color.Transparent),
                    center = androidx.compose.ui.geometry.Offset(Float.POSITIVE_INFINITY, Float.POSITIVE_INFINITY),
                    radius = 600f,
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
    shape: Shape = RoundedCornerShape(16.dp),
    strong: Boolean = false,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(20.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val press = if (onClick != null) Modifier.pressScale(0.98f) else Modifier
    val click = if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier

    // Boards card recipe: `card` fill (darker than the old surfaceSolid — reads
    // as a soft frost over the canvas, not a gray slab), 16dp radius, dark 4 /
    // light 8 elevation.
    val elevation = when {
        strong -> if (c.isDark) 6.dp else 10.dp
        else -> if (c.isDark) 4.dp else 8.dp
    }
    Box(
        modifier = modifier
            .then(press)
            .shadow(elevation = elevation, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.card)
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
