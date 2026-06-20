package site.tapiz.student.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import site.tapiz.student.ui.theme.AppColors

/** Shared blur source so glass surfaces can frost whatever scrolls behind them. */
val LocalHazeState = compositionLocalOf<HazeState?> { null }

/**
 * Light neutral canvas with a few soft tinted blobs. Provides a [HazeState] that
 * glass surfaces ([GlassCard], bars …) sample to produce a real frosted blur of
 * the content drawn on top of it.
 */
@Composable
fun GradientBackground(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val hazeState = remember { HazeState() }
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(c.canvasTop, c.canvasBottom)))
            // Everything drawn here becomes the blur source for hazeEffect().
            .hazeSource(hazeState),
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
        CompositionLocalProvider(LocalHazeState provides hazeState) {
            content()
        }
    }
}

/**
 * Content card — crisp white, heavily rounded, with a soft diffuse shadow so it
 * floats over the canvas (matching the reference healthtech UI). Cards are solid
 * white here; the real frosted blur is reserved for the floating nav bar.
 */
@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(28.dp),
    strong: Boolean = false,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(20.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    Box(
        modifier = modifier
            // Tappable cards get springy press feedback for an interactive feel.
            .then(if (onClick != null) Modifier.pressScale(0.98f) else Modifier)
            .shadow(elevation = 18.dp, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.card)
            .then(if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier)
            .border(1.dp, c.stroke, shape)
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
