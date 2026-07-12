package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.withTransform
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
 * Full-screen animated canvas, sibling of [AnimatedLetterBackground]: the same
 * base gradient as [GradientBackground], plus a large tilted "glass pane" — a
 * skewed quad slowly turning and drifting across the canvas. Kept around as
 * the plain-shape option; the brand loading screen currently uses the "T"
 * glyph variant instead.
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
        }
        content()
    }
}

/**
 * Full-screen animated canvas, sibling of [AnimatedLoadingBackground]: instead
 * of a rectangular pane, the same skew/turn/drift motion is applied to a large
 * "T" shape (the brand glyph — top bar + stem, same proportions as
 * [TapizLogo]) so the glyph itself appears to tilt in 3D, rather than a
 * separate watermark spinning behind an unrelated panel.
 */
@Composable
fun AnimatedLetterBackground(
    modifier: Modifier = Modifier,
    content: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit,
) {
    val c = AppColors
    val transition = rememberInfiniteTransition(label = "loadingLetterDrift")
    val turn by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(14_000, easing = LinearEasing)),
        label = "loadingLetterTurn",
    )
    val driftT by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(19_000, easing = LinearEasing)),
        label = "loadingLetterDriftT",
    )

    val glyphAlpha = if (c.isDark) 0.30f else 0.22f

    Box(modifier = modifier.background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom)))) {
        Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val turnAngle = turn * 2f * Math.PI.toFloat()
            // Shear factors — same recipe as the tilted pane, expressed as
            // ratios so they plug straight into a Matrix instead of raw pixels.
            val shearX = cos(turnAngle) * 0.55f
            val shearY = sin(turnAngle * 0.5f) * 0.12f
            val driftAngle = driftT * 2f * Math.PI.toFloat()
            val cx = w * 0.5f + cos(driftAngle) * w * 0.10f
            val cy = h * 0.42f + sin(driftAngle) * h * 0.08f

            // "T" glyph on a 48-unit grid (mirrors TapizLogo/newicons brand
            // icon): bar (10,11.5,28×9 r4.5) + stem (19.5,6,9×36 r4.5), built
            // centred on the origin so the shear transform below pivots
            // around the glyph's own centre, then translated out to (cx, cy).
            // This low-alpha watermark keeps the bar as one solid rect (no
            // gap cut) since the overlap is imperceptible at this opacity.
            val glyphSize = size.minDimension * 1.15f
            val u = glyphSize / 48f
            val half = 24f * u

            fun rect(x: Float, y: Float, w0: Float, h0: Float, r: Float) = Path().apply {
                addRoundRect(
                    androidx.compose.ui.geometry.RoundRect(
                        left = x - half, top = y - half,
                        right = x - half + w0, bottom = y - half + h0,
                        cornerRadius = androidx.compose.ui.geometry.CornerRadius(r, r),
                    ),
                )
            }

            val topBar = rect(10f * u, 11.5f * u, 28f * u, 9f * u, 4.5f * u)
            val stem = rect(19.5f * u, 6f * u, 9f * u, 36f * u, 4.5f * u)

            val brush = Brush.linearGradient(
                colors = listOf(
                    c.primary.copy(alpha = glyphAlpha * 0.5f),
                    c.primary.copy(alpha = glyphAlpha),
                    c.primary.copy(alpha = glyphAlpha * 0.5f),
                ),
                start = Offset(-half, -half),
                end = Offset(half, half),
            )

            withTransform({
                translate(cx, cy)
                transform(
                    androidx.compose.ui.graphics.Matrix().apply {
                        this[1, 0] = shearX
                        this[0, 1] = -shearY
                    },
                )
            }) {
                drawPath(topBar, brush = brush)
                drawPath(stem, brush = brush)
            }
        }
        content()
    }
}

/**
 * Content card in the Ink & Ember style: a solid rounded surface with a hairline
 * border and soft elevation (no offset/brutal shadow). Tappable cards get a
 * light press-scale.
 */
@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(12.dp),
    strong: Boolean = false,
    withBorder: Boolean = true,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(20.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val press = if (onClick != null) Modifier.pressScale(0.98f) else Modifier
    val click = if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier
    val border = if (withBorder) Modifier.border(1.dp, c.stroke, shape) else Modifier

    // Ink & Ember card recipe: `card` fill, 12dp radius (--radius-lg). Web's
    // --tapiz-shadow-sm/md are near-flat (0 1px 2px / 0 16px 44px at low alpha)
    // — keep elevation minimal so cards read as flat surfaces, not lifted tiles.
    val elevation = when {
        strong -> if (c.isDark) 3.dp else 4.dp
        else -> if (c.isDark) 1.dp else 2.dp
    }
    Box(
        modifier = modifier
            .then(press)
            .shadow(elevation = elevation, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.card)
            .then(border)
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
    shape: Shape = RoundedCornerShape(12.dp),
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

/** One cell of a [BentoStrip]. */
data class BentoCell(
    val label: String,
    val value: String,
    val onClick: (() -> Unit)? = null,
)

/**
 * Web-style stat strip/bento: one bordered surface split into 2-3 equal cells
 * by hairline dividers, cells alternating a faint tint so the strip reads as a
 * single instrument rather than separate cards (`DashboardBento`/hero
 * stat-strip on the web dashboard — see `tapiz-design-system` `theme.css`
 * `--tapiz-bg-surface-muted` tint pattern). Replaces the previous approach of
 * several independent [GlassCard]s in a `Row` for KPI/mini-stat groups.
 */
@Composable
fun BentoStrip(cells: List<BentoCell>, modifier: Modifier = Modifier) {
    val c = AppColors
    val shape = RoundedCornerShape(12.dp)
    androidx.compose.foundation.layout.Row(
        modifier = modifier
            .fillMaxSize()
            .clip(shape)
            .background(c.card)
            .border(1.dp, c.strokeStrong, shape),
    ) {
        cells.forEachIndexed { index, cell ->
            val tinted = index % 2 == 1
            val dividerColor = c.stroke
            val cellModifier = Modifier
                .weight(1f)
                .then(if (tinted) Modifier.background(c.surfaceSolid.copy(alpha = 0.45f)) else Modifier)
                // Divider on the trailing edge only — a full BorderStroke would
                // draw all four sides per cell, showing up as a stray box.
                .then(
                    if (index < cells.lastIndex) {
                        Modifier.drawBehind {
                            drawLine(
                                color = dividerColor,
                                start = androidx.compose.ui.geometry.Offset(size.width, 0f),
                                end = androidx.compose.ui.geometry.Offset(size.width, size.height),
                                strokeWidth = 1.dp.toPx(),
                            )
                        }
                    } else {
                        Modifier
                    },
                )
                .then(if (cell.onClick != null) Modifier.clickableNoRipple(cell.onClick) else Modifier)
                .padding(horizontal = 14.dp, vertical = 14.dp)
            androidx.compose.foundation.layout.Column(cellModifier) {
                androidx.compose.material3.Text(
                    cell.label.uppercase(),
                    style = androidx.compose.material3.MaterialTheme.typography.labelSmall,
                    color = c.textMuted,
                    fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold,
                    maxLines = 1,
                )
                androidx.compose.foundation.layout.Spacer(Modifier.height(6.dp))
                androidx.compose.material3.Text(
                    cell.value,
                    style = androidx.compose.material3.MaterialTheme.typography.headlineSmall,
                    color = c.primary,
                    fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
                    maxLines = 1,
                )
            }
        }
    }
}
