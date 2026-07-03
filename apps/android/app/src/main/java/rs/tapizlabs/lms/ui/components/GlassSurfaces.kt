package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import kotlin.math.cos
import kotlin.math.sin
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
    val topGlow = animateFloatAsState(
        targetValue = baseTopGlow,
        animationSpec = spec,
        label = "backgroundGlowTop",
    ).value
    val bottomGlow = animateFloatAsState(
        targetValue = baseBottomGlow,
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
 * Full-screen animated canvas for the brand loading screen: the same base
 * gradient as [GradientBackground], plus one oversized, low-alpha [TapizLogo]
 * that slowly drifts around the canvas while continuously rotating in 3D
 * (rotationY, with a touch of rotationX so it doesn't read as a flat spin) —
 * an ambient watermark rather than a static or purely alpha-pulsing gradient.
 * Distinct from [GradientBackground] so ordinary screens keep the calm, static
 * glow; only the loading screen gets this busier motion.
 */
@Composable
fun AnimatedLoadingBackground(
    modifier: Modifier = Modifier,
    content: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit,
) {
    val c = AppColors
    val transition = rememberInfiniteTransition(label = "loadingBackgroundDrift")
    // Continuous 3D spin — a touch of X-tilt riding on the Y-turn so it reads as
    // a tumbling glyph rather than a flat card flip.
    val spinY by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(animation = tween(9_000, easing = LinearEasing)),
        label = "loadingLogoSpinY",
    )
    val tiltT by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(6_000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "loadingLogoTilt",
    )
    // Slow orbit around the canvas centre — the "lagano se pomera" drift.
    val driftT by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(22_000, easing = LinearEasing)),
        label = "loadingLogoDrift",
    )

    Box(
        modifier = modifier.background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom))),
        contentAlignment = Alignment.Center,
    ) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val logoSize = maxWidth * 0.68f
            val orbitR = maxWidth * 0.10f
            val driftAngle = driftT * 2f * Math.PI.toFloat()
            val offsetX = (cos(driftAngle) * orbitR.value).dp
            val offsetY = (sin(driftAngle) * orbitR.value * 0.6f).dp

            TapizLogo(
                size = logoSize,
                tile = false,
                glyphColor = c.primary.copy(alpha = if (c.isDark) 0.16f else 0.14f),
                modifier = Modifier
                    .align(Alignment.Center)
                    .offset(x = offsetX, y = offsetY)
                    .graphicsLayer {
                        rotationY = spinY
                        rotationX = sin(tiltT * 2f * Math.PI.toFloat()) * 12f
                        cameraDistance = 24f * density
                    },
            )
        }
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
