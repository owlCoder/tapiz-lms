package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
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
                    center = Offset(0f, 0f),
                    radius = 700f,
                )
            )
            // Bottom-right radial glow.
            .background(
                Brush.radialGradient(
                    colors = listOf(c.primary.copy(alpha = bottomGlow), Color.Transparent),
                    center = Offset(Float.POSITIVE_INFINITY, Float.POSITIVE_INFINITY),
                    radius = 600f,
                )
            ),
    ) {
        content()
    }
}

/**
 * Full-screen animated canvas for the brand loading screen: the same base
 * gradient as [GradientBackground], plus a large tilted "glass pane" — a
 * skewed quad with a couple of internal fold lines and a bright highlight
 * edge sweeping along it — slowly turning and drifting across the canvas.
 * Reads as an ambient 3D panel catching light, not a static or purely
 * alpha-pulsing gradient. Distinct from [GradientBackground] so ordinary
 * screens keep the calm, static glow; only the loading screen gets this
 * busier motion.
 */
@Composable
fun AnimatedLoadingBackground(
    modifier: Modifier = Modifier,
    content: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit,
) {
    val c = AppColors
    val transition = rememberInfiniteTransition(label = "loadingBackgroundDrift")
    // Slow full cycle of the pane's skew — what reads as the panel "turning"
    // in 3D without an actual 3D engine.
    val turn by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(14_000, easing = LinearEasing)),
        label = "loadingPaneTurn",
    )
    // Highlight edge sweeping along the pane's long axis, its own cycle so it
    // doesn't feel locked to the turn.
    val sweep by transition.animateFloat(
        initialValue = -0.3f,
        targetValue = 1.3f,
        animationSpec = infiniteRepeatable(animation = tween(3_200, easing = LinearEasing)),
        label = "loadingPaneSweep",
    )
    // Gentle drift of the whole pane's centre across the canvas.
    val driftT by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(19_000, easing = LinearEasing)),
        label = "loadingPaneDrift",
    )

    val paneAlpha = if (c.isDark) 0.22f else 0.16f

    Box(modifier = modifier.background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom)))) {
        Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val turnAngle = turn * 2f * Math.PI.toFloat()
            // Skew factors cycle through a full turn so the quad appears to
            // rotate through face-on and edge-on, like a card turning in space.
            val skewX = cos(turnAngle) * w * 0.55f
            val skewTop = sin(turnAngle * 0.5f) * h * 0.12f
            val driftAngle = driftT * 2f * Math.PI.toFloat()
            val cx = w * 0.5f + cos(driftAngle) * w * 0.18f
            val cy = h * 0.42f + sin(driftAngle) * h * 0.10f
            val paneW = w * 1.3f
            val paneH = h * 0.62f

            val topLeft = Offset(cx - paneW / 2f + skewX * 0.5f, cy - paneH / 2f + skewTop)
            val topRight = Offset(cx + paneW / 2f + skewX * 0.5f, cy - paneH / 2f - skewTop)
            val bottomRight = Offset(cx + paneW / 2f - skewX * 0.5f, cy + paneH / 2f - skewTop)
            val bottomLeft = Offset(cx - paneW / 2f - skewX * 0.5f, cy + paneH / 2f + skewTop)

            val panePath = Path().apply {
                moveTo(topLeft.x, topLeft.y)
                lineTo(topRight.x, topRight.y)
                lineTo(bottomRight.x, bottomRight.y)
                lineTo(bottomLeft.x, bottomLeft.y)
                close()
            }

            drawPath(
                path = panePath,
                brush = Brush.linearGradient(
                    colors = listOf(
                        c.primary.copy(alpha = paneAlpha * 0.4f),
                        c.primary.copy(alpha = paneAlpha),
                        c.primary.copy(alpha = paneAlpha * 0.4f),
                    ),
                    start = topLeft,
                    end = bottomRight,
                ),
            )
            // A couple of internal fold lines suggest facets on the pane.
            listOf(0.35f, 0.68f).forEach { f ->
                val a = Offset(
                    topLeft.x + (topRight.x - topLeft.x) * f,
                    topLeft.y + (topRight.y - topLeft.y) * f,
                )
                val b = Offset(
                    bottomLeft.x + (bottomRight.x - bottomLeft.x) * f,
                    bottomLeft.y + (bottomRight.y - bottomLeft.y) * f,
                )
                drawLine(
                    color = c.primary.copy(alpha = paneAlpha * 0.5f),
                    start = a,
                    end = b,
                    strokeWidth = 1.dp.toPx(),
                )
            }
            // Bright highlight edge sweeping along the pane's long axis.
            if (sweep in -0.05f..1.05f) {
                val hlTop = Offset(
                    topLeft.x + (topRight.x - topLeft.x) * sweep,
                    topLeft.y + (topRight.y - topLeft.y) * sweep,
                )
                val hlBottom = Offset(
                    bottomLeft.x + (bottomRight.x - bottomLeft.x) * sweep,
                    bottomLeft.y + (bottomRight.y - bottomLeft.y) * sweep,
                )
                drawLine(
                    color = c.primary.copy(alpha = 0.55f),
                    start = hlTop,
                    end = hlBottom,
                    strokeWidth = 2.dp.toPx(),
                )
            }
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
