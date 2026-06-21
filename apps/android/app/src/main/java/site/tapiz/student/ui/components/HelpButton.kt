package site.tapiz.student.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.QuestionMark
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion

/** A page's help text, surfaced via the top-right "?" button. */
data class HelpInfo(val title: String, val message: String)

/**
 * The "?" trigger — a transparent circle with a theme-aware neutral ring and
 * glyph (dark on light, light on dark; both [AppColors.textPrimary], not the
 * primary accent). Pair it with a [HelpTooltipOverlay] rendered above the
 * blurred content.
 */
@Composable
fun HelpButton(onClick: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .size(36.dp)
            .pressScale()
            .clip(CircleShape)
            .border(1.5.dp, AppColors.textPrimary, CircleShape)
            .clickableNoRipple(onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            Icons.Outlined.QuestionMark,
            contentDescription = "Pomoć",
            tint = AppColors.textPrimary,
            modifier = Modifier.size(18.dp),
        )
    }
}

/**
 * A page-help tooltip shown as a top-anchored balloon over a dimmed scrim. The
 * host blurs its own content behind this (see the overlay pattern in
 * MainScaffold), so everything except the tooltip is blurred while it's open.
 * Tapping the scrim dismisses it.
 */
@Composable
fun HelpTooltipOverlay(
    visible: Boolean,
    title: String,
    message: String,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(Motion.enterTween(160)),
        exit = fadeOut(Motion.exitTween(120)),
        modifier = modifier,
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.18f))
                .clickableNoRipple(onDismiss),
        ) {
            // The balloon sits near the top, where the "?" button lives.
            AnimatedVisibility(
                visible = visible,
                enter = fadeIn(Motion.enterTween(180)) + scaleIn(Motion.enterTween(180), initialScale = 0.92f),
                exit = fadeOut(Motion.exitTween(120)) + scaleOut(Motion.exitTween(120), targetScale = 0.92f),
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .statusBarsPadding()
                    .padding(top = 92.dp, end = 20.dp, start = 20.dp),
            ) {
                Column(
                    modifier = Modifier
                        .widthIn(max = 300.dp)
                        .shadow(12.dp, RoundedCornerShape(16.dp), spotColor = AppColors.shadow)
                        .clip(RoundedCornerShape(16.dp))
                        .background(AppColors.surfaceSolid)
                        .border(1.dp, AppColors.stroke, RoundedCornerShape(16.dp))
                        // Swallow taps so tapping the balloon doesn't dismiss it.
                        .clickableNoRipple {}
                        .padding(16.dp),
                ) {
                    Text(
                        title,
                        style = MaterialTheme.typography.titleSmall,
                        color = AppColors.textPrimary,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Spacer(Modifier.size(4.dp))
                    Text(
                        message,
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                    )
                }
            }
        }
    }
}
