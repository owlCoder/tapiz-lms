package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Brand loading screen shown while [rs.tapizlabs.lms.ui.SessionState.Loading] is
 * resolving — which, for an already-logged-in user, also covers the dashboard's
 * first fetch (primed in RootViewModel before MainScaffold mounts), so this is
 * the only loading surface seen between app launch and a fully-populated
 * dashboard: no second skeleton, no overlap with the bottom nav bar. Sits on top
 * of [AnimatedLetterBackground] (the tilting brand "T") so the handoff from the
 * native cold-start splash reads as one continuous screen instead of a jump
 * between two static states.
 */
@Composable
fun SessionLoadingScreen(modifier: Modifier = Modifier) {
    val c = AppColors
    val strings = LocalStrings.current
    val transition = rememberInfiniteTransition(label = "sessionLoadingPulse")
    val pulseScale by transition.animateFloat(
        initialValue = 1f,
        targetValue = 1.15f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulseScale",
    )
    val pulseAlpha by transition.animateFloat(
        initialValue = 1f,
        targetValue = 0.35f,
        animationSpec = infiniteRepeatable(
            animation = tween(1800, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulseAlpha",
    )

    AnimatedLetterBackground(modifier.fillMaxSize()) {
        Canvas(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 24.dp, bottom = 56.dp)
                .size(36.dp)
                .scale(pulseScale),
        ) {
            drawCircle(
                color = c.primary.copy(alpha = pulseAlpha),
                style = Stroke(width = 2.5.dp.toPx()),
            )
        }
        Column(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .fillMaxWidth(0.62f)
                .padding(start = 24.dp, end = 24.dp, bottom = 56.dp),
        ) {
            Text(
                text = strings.sessionLoadingEyebrow,
                style = MaterialTheme.typography.bodyMedium,
                color = c.textMuted,
            )
            Text(
                text = strings.sessionLoadingTitle,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.SemiBold,
                color = c.textPrimary,
                maxLines = 3,
            )
        }
    }
}
