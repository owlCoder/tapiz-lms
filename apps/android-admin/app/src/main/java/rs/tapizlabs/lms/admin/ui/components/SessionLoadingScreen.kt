package rs.tapizlabs.lms.admin.ui.components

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
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AdminAnimatedMarkBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors

/**
 * Brand loading screen shown while [RootViewModel] resolves the onboarding/
 * session state on cold start. Sits on top of [AdminAnimatedMarkBackground]
 * (the tilting hexagon + node mark) so the loading window reads as one
 * continuous brand surface instead of a bare spinner. Mirrors Tapiz Boards'/
 * LMS's SessionLoadingScreen.
 */
@Composable
fun SessionLoadingScreen(modifier: Modifier = Modifier) {
    val colors = AppColors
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

    AdminAnimatedMarkBackground(modifier.fillMaxSize()) {
        Canvas(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 24.dp, bottom = 56.dp)
                .size(36.dp)
                .scale(pulseScale),
        ) {
            drawCircle(
                color = colors.hero.copy(alpha = pulseAlpha),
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
                text = stringResource(R.string.session_loading_eyebrow),
                style = MaterialTheme.typography.bodyMedium,
                color = colors.textSecondary,
            )
            Text(
                text = stringResource(R.string.session_loading_title),
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.SemiBold,
                color = colors.textPrimary,
                maxLines = 3,
            )
        }
    }
}
