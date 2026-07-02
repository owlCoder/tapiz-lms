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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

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
