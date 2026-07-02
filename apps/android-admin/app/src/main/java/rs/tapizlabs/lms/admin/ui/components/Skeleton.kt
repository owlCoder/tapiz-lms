package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * A single pulsing placeholder block. Building block for every list/content
 * skeleton in the app — pages use [SkeletonBox] shapes instead of a spinner
 * for their main content load state (spinners stay button-local only, e.g.
 * [rs.tapizlabs.lms.admin.ui.auth.AuthPrimaryButton]).
 */
@Composable
fun SkeletonBox(modifier: Modifier = Modifier, cornerRadius: Dp = 8.dp) {
    val transition = rememberInfiniteTransition(label = "skeleton")
    val alpha by transition.animateFloat(
        initialValue = 0.35f,
        targetValue = 0.85f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 900, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "skeletonAlpha",
    )
    androidx.compose.foundation.layout.Box(
        modifier = modifier
            .clip(RoundedCornerShape(cornerRadius))
            .background(AppColors.cardAlt.copy(alpha = alpha)),
    )
}

/** Skeleton for a single card row (avatar/icon chip + two text lines), the most common list-item shape in the app. */
@Composable
fun SkeletonRow(modifier: Modifier = Modifier) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .padding(Spacing.lg),
    ) {
        SkeletonBox(modifier = Modifier.width(44.dp).height(44.dp), cornerRadius = 14.dp)
        Column(modifier = Modifier.padding(start = Spacing.lg).fillMaxWidth()) {
            SkeletonBox(modifier = Modifier.fillMaxWidth(0.55f).height(16.dp))
            Spacer(Modifier.height(Spacing.sm))
            SkeletonBox(modifier = Modifier.fillMaxWidth(0.35f).height(12.dp))
        }
    }
}

/** A column of [count] [SkeletonRow]s — drop-in replacement for a page-level `CircularProgressIndicator`. */
@Composable
fun SkeletonList(modifier: Modifier = Modifier, count: Int = 5) {
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        repeat(count) { SkeletonRow() }
    }
}
