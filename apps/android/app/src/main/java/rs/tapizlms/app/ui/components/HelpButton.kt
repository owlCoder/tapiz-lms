package rs.tapizlms.app.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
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
import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion

/** A page's help text, surfaced via the top-right "?" button. */
data class HelpInfo(val title: String, val message: String)

/**
 * The "?" trigger uses the same soft icon-chip language as section headings.
 * Its transparent touch target is larger than the visible chip, so it stays easy
 * to tap without competing with the page title.
 * Pair it with a [HelpTooltipOverlay] rendered above the blurred content.
 */
@Composable
fun HelpButton(onClick: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .offset(y = 3.dp)
            .size(40.dp)
            .pressScale()
            .clip(CircleShape)
            .clickableNoRipple(onClick),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .size(30.dp)
                .clip(CircleShape)
                .background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Outlined.QuestionMark,
                contentDescription = "Pomoć",
                tint = AppColors.primary,
                modifier = Modifier.size(16.dp),
            )
        }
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
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(
                            modifier = Modifier
                                .size(32.dp)
                                .pressScale()
                                .clip(CircleShape)
                                .background(AppColors.accentSoft)
                                .clickableNoRipple(onDismiss),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.AutoMirrored.Outlined.ArrowBack,
                                contentDescription = "Zatvori pomoć",
                                tint = AppColors.primary,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                        Spacer(Modifier.size(10.dp))
                        Text(
                            title,
                            style = MaterialTheme.typography.titleSmall,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Spacer(Modifier.size(10.dp))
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
