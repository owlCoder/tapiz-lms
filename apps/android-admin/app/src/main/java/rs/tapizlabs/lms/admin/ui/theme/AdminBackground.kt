package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Matrix
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.unit.dp
import kotlin.math.cos
import kotlin.math.sin

/**
 * Signature full-bleed background for the admin app: the theme canvas with an
 * olive-lime glow rising from the bottom (the reference design's trademark
 * gradient). Every full-screen route (auth, onboarding, dashboard) should sit
 * on this instead of a flat canvas fill.
 */
@Composable
fun AdminGlowBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit,
) {
    val colors = AppColors
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(colors.canvas)
            .background(
                Brush.verticalGradient(
                    0.0f to colors.canvas.copy(alpha = 0f),
                    0.55f to colors.canvas.copy(alpha = 0f),
                    1.0f to colors.glow,
                ),
            ),
        content = content,
    )
}

/**
 * Animated variant of the signature background used by the auth flow: the same
 * near-black canvas base, but with slow-drifting, heavily blurred colour orbs
 * (lime hero, magenta accent, yellow variant) softly pulsing behind the
 * content — a lively "aurora/mesh" feel for the fintech identity. The orbs live
 * in their own [blur]-ed layer so the form content stays perfectly crisp. Same
 * signature as [AdminGlowBackground]; other screens keep using the static one.
 */
@Composable
fun AdminAnimatedBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit,
) {
    val colors = AppColors
    // Hoist tokens out of the Canvas DrawScope (AppColors is a @Composable getter).
    val canvas = colors.canvas
    val glow = colors.glow
    val hero = colors.hero
    val accent = colors.accent
    val variant = colors.variant

    val transition = rememberInfiniteTransition(label = "aurora")
    // Three independent slow phases so the orbs never move in lockstep.
    val drift1 by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 11000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "drift1",
    )
    val drift2 by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 14000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "drift2",
    )
    val pulse by transition.animateFloat(
        initialValue = 0.85f,
        targetValue = 1.15f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 6500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulse",
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(canvas),
    ) {
        // Blurred orb layer — its own Box so .blur() never touches the content.
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .blur(90.dp),
        ) {
            val w = size.width
            val h = size.height

            // Lime hero orb — drifts across the upper area.
            val heroCenter = Offset(
                x = w * (0.28f + 0.20f * drift1),
                y = h * (0.24f + 0.10f * drift2),
            )
            val heroRadius = w * 0.55f * pulse
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(hero.copy(alpha = 0.30f), Color.Transparent),
                    center = heroCenter,
                    radius = heroRadius,
                ),
                radius = heroRadius,
                center = heroCenter,
            )

            // Magenta accent orb — drifts across the lower-right.
            val accentCenter = Offset(
                x = w * (0.78f - 0.18f * drift2),
                y = h * (0.72f + 0.12f * drift1),
            )
            val accentRadius = w * 0.50f * (2f - pulse)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(accent.copy(alpha = 0.26f), Color.Transparent),
                    center = accentCenter,
                    radius = accentRadius,
                ),
                radius = accentRadius,
                center = accentCenter,
            )

            // Yellow variant orb — gentle counter-drift on the left.
            val variantCenter = Offset(
                x = w * (0.16f + 0.14f * drift2),
                y = h * (0.62f - 0.14f * drift1),
            )
            val variantRadius = w * 0.42f * pulse
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(variant.copy(alpha = 0.16f), Color.Transparent),
                    center = variantCenter,
                    radius = variantRadius,
                ),
                radius = variantRadius,
                center = variantCenter,
            )
        }

        // Keep the trademark olive-lime glow rising from the bottom on top of
        // the orbs so the identity + content legibility are preserved.
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        0.0f to canvas.copy(alpha = 0f),
                        0.62f to canvas.copy(alpha = 0f),
                        1.0f to glow,
                    ),
                ),
            content = content,
        )
    }
}

/**
 * Full-screen animated canvas for the brand loading screen: the theme canvas
 * plus the Admin hexagon + node mark (same geometry as the launcher glyph)
 * drawn large and low-alpha, continuously skewed/turned and gently drifting —
 * an ambient "tilting glyph" rather than a static or purely alpha-pulsing
 * gradient. Mirrors Tapiz Boards'/LMS's AnimatedMarkBackground so the loading
 * screens across the Tapiz Android apps read as one family.
 */
@Composable
fun AdminAnimatedMarkBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit,
) {
    val colors = AppColors
    val transition = rememberInfiniteTransition(label = "loadingMarkDrift")
    val turn by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(14_000, easing = LinearEasing)),
        label = "loadingMarkTurn",
    )
    val driftT by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(19_000, easing = LinearEasing)),
        label = "loadingMarkDriftT",
    )

    val glyphAlpha = if (colors.isDark) 0.30f else 0.22f

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(colors.canvas),
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val turnAngle = turn * 2f * Math.PI.toFloat()
            val shearX = cos(turnAngle) * 0.55f
            val shearY = sin(turnAngle * 0.5f) * 0.12f
            val driftAngle = driftT * 2f * Math.PI.toFloat()
            val cx = w * 0.5f + cos(driftAngle) * w * 0.10f
            val cy = h * 0.42f + sin(driftAngle) * h * 0.08f

            // Hexagon + node mark on a 64-unit grid (mirrors the launcher glyph):
            // hexagon boundary, a short stem bar, and a diamond node at the centre.
            // Built centred on the origin so the shear transform pivots around the
            // mark's own centre, then translated out to (cx, cy).
            val markSize = size.minDimension * 1.15f
            val u = markSize / 64f
            val half = 32f * u

            fun grid(v: Float) = v * u - half

            val hexagon = Path().apply {
                moveTo(grid(32f), grid(10f))
                lineTo(grid(49.05f), grid(20f))
                lineTo(grid(49.05f), grid(40f))
                lineTo(grid(32f), grid(50f))
                lineTo(grid(14.95f), grid(40f))
                lineTo(grid(14.95f), grid(20f))
                close()
            }
            val stem = Path().apply {
                addRoundRect(
                    RoundRect(
                        left = grid(29f), top = grid(14f),
                        right = grid(35f), bottom = grid(20f),
                        cornerRadius = CornerRadius(3f * u, 3f * u),
                    ),
                )
            }
            val node = Path().apply {
                moveTo(grid(32f), grid(24f))
                lineTo(grid(40f), grid(32f))
                lineTo(grid(32f), grid(40f))
                lineTo(grid(24f), grid(32f))
                close()
            }

            val brush = Brush.linearGradient(
                colors = listOf(
                    colors.hero.copy(alpha = glyphAlpha * 0.5f),
                    colors.hero.copy(alpha = glyphAlpha),
                    colors.hero.copy(alpha = glyphAlpha * 0.5f),
                ),
                start = Offset(-half, -half),
                end = Offset(half, half),
            )

            withTransform({
                translate(cx, cy)
                transform(
                    Matrix().apply {
                        this[1, 0] = shearX
                        this[0, 1] = -shearY
                    },
                )
            }) {
                drawPath(hexagon, color = colors.hero.copy(alpha = glyphAlpha), style = Stroke(width = 5f * u))
                drawPath(stem, brush = brush)
                drawPath(node, brush = brush)
            }
        }
        content()
    }
}
