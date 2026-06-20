package site.tapiz.student.ui.components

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
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors

/**
 * Animated shimmer fill. Use [shimmer] on any clipped box to give it a moving
 * highlight — the basis for skeleton placeholders shown while data loads (much
 * nicer than a bare spinner).
 */
@Composable
fun Modifier.shimmer(shape: Shape = RoundedCornerShape(8.dp)): Modifier {
    val c = AppColors
    val base = if (c.isDark) androidx.compose.ui.graphics.Color(0xFF20242A) else androidx.compose.ui.graphics.Color(0xFFE7EBE9)
    val highlight = if (c.isDark) androidx.compose.ui.graphics.Color(0xFF2C3138) else androidx.compose.ui.graphics.Color(0xFFF3F6F4)

    val transition = rememberInfiniteTransition(label = "shimmer")
    val x by transition.animateFloat(
        initialValue = -2f,
        targetValue = 2f,
        animationSpec = infiniteRepeatable(tween(1100), RepeatMode.Restart),
        label = "shimmerX",
    )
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

/** A column of [count] skeleton cards. */
@Composable
fun SkeletonList(count: Int = 3, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        repeat(count) { SkeletonCard() }
    }
}
