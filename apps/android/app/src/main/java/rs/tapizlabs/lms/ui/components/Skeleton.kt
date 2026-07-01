package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Shared shimmer phase. Every skeleton on screen reads from ONE infinite
 * transition instead of spinning up its own — so a `SkeletonList(count = 6)`
 * runs a single animation (all bars stay in sync) rather than six unsynced ones.
 * Defaults to a private transition if a skeleton is used outside [SkeletonHost],
 * but the public skeleton composables below provide the host for free.
 */
private val LocalShimmerPhase = compositionLocalOf<Float?> { null }

@Composable
private fun rememberSharedShimmerPhase(): Float {
    val provided = LocalShimmerPhase.current
    if (provided != null) return provided
    val transition = rememberInfiniteTransition(label = "shimmer")
    val x by transition.animateFloat(
        initialValue = -2f,
        targetValue = 2f,
        animationSpec = infiniteRepeatable(tween(1100), RepeatMode.Restart),
        label = "shimmerX",
    )
    return x
}

/**
 * Drives one shimmer animation for everything inside [content]. Wrap a cluster of
 * skeletons (a whole loading screen) in this so they share a single clock.
 */
@Composable
fun SkeletonHost(content: @Composable () -> Unit) {
    val transition = rememberInfiniteTransition(label = "shimmer")
    val x by transition.animateFloat(
        initialValue = -2f,
        targetValue = 2f,
        animationSpec = infiniteRepeatable(tween(1100), RepeatMode.Restart),
        label = "shimmerX",
    )
    CompositionLocalProvider(LocalShimmerPhase provides x) { content() }
}

/**
 * Animated shimmer fill. Use [shimmer] on any clipped box to give it a moving
 * highlight — the basis for skeleton placeholders shown while data loads (much
 * nicer than a bare spinner). Reads the shared phase from [SkeletonHost] when
 * present so sibling skeletons animate in lock-step.
 */
@Composable
fun Modifier.shimmer(shape: Shape = RoundedCornerShape(8.dp)): Modifier {
    val c = AppColors
    val base = if (c.isDark) androidx.compose.ui.graphics.Color(0xFF20242A) else androidx.compose.ui.graphics.Color(0xFFE7EBE9)
    val highlight = if (c.isDark) androidx.compose.ui.graphics.Color(0xFF2C3138) else androidx.compose.ui.graphics.Color(0xFFF3F6F4)

    val x = rememberSharedShimmerPhase()
    val brush = Brush.linearGradient(
        colors = listOf(base, highlight, base),
        start = Offset(x * 200f, 0f),
        end = Offset((x + 1f) * 200f, 0f),
    )
    return this.clip(shape).background(brush)
}

/** A single skeleton bar. */
@Composable
fun SkeletonBar(modifier: Modifier = Modifier, height: Int = 14) {
    Box(modifier.height(height.dp).shimmer())
}

/** Skeleton stand-in for a list card (icon + two lines). */
@Composable
fun SkeletonCard(modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(46.dp).shimmer(CircleShape))
            Column(Modifier.padding(start = 14.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SkeletonBar(Modifier.fillMaxWidth(0.7f))
                SkeletonBar(Modifier.fillMaxWidth(0.45f), height = 12)
            }
        }
    }
}

/** A column of [count] skeleton cards, all sharing one shimmer clock. */
@Composable
fun SkeletonList(count: Int = 3, modifier: Modifier = Modifier) {
    SkeletonHost {
        Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            repeat(count) { SkeletonCard() }
        }
    }
}

/**
 * Lightweight skeleton for a compact section (no card chrome) — a few shimmer
 * lines of decreasing width. Use this in place of a centred spinner inside an
 * already-bordered surface (expandable score row, picker results, a small sheet).
 */
@Composable
fun SkeletonLines(
    lines: Int = 3,
    modifier: Modifier = Modifier,
) {
    SkeletonHost {
        Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            repeat(lines) { i ->
                val fraction = when (i % 3) {
                    0 -> 0.9f
                    1 -> 0.65f
                    else -> 0.78f
                }
                SkeletonBar(Modifier.fillMaxWidth(fraction), height = 13)
            }
        }
    }
}
