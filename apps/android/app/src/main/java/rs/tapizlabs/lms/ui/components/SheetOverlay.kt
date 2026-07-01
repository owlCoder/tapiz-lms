package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Generic bottom-sheet overlay (dimmed + slide-up panel) matching the
 * notifications/search overlay language: tap the scrim or the back arrow to
 * dismiss; taps inside the panel are consumed. The panel carries a back-arrow +
 * title header and hosts arbitrary [content]. Extracted from NotificationsOverlay
 * so other quick surfaces (e.g. change password) reuse the same chrome.
 */
@Composable
fun SheetOverlay(
    visible: Boolean,
    title: String,
    onDismiss: () -> Unit,
    /** Optional secondary line under the title (e.g. session type · number). */
    subtitle: String? = null,
    /** Fixed sheet height as a fraction of the screen, or null to wrap content. */
    heightFraction: Float? = 0.82f,
    content: @Composable ColumnScope.() -> Unit,
) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(Motion.enterTween(Motion.Normal)),
        exit = fadeOut(Motion.exitTween(Motion.Fast)),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.32f))
                .clickableNoRipple(onDismiss),
        ) {
            AnimatedVisibility(
                visible = visible,
                enter = slideInVertically(Motion.offsetSpring) { it } + fadeIn(Motion.enterTween(Motion.Normal)),
                exit = slideOutVertically(Motion.exitTween(Motion.Normal)) { it } + fadeOut(Motion.exitTween(Motion.Fast)),
                modifier = Modifier.align(Alignment.BottomCenter),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        // Fixed fraction, or wrap to content (e.g. the compact QR
                        // scanner sheet) when heightFraction is null.
                        .then(if (heightFraction != null) Modifier.fillMaxHeight(heightFraction) else Modifier)
                        .clip(RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp))
                        .background(AppColors.surfaceSolid)
                        .clickableNoRipple { /* consume taps inside the sheet */ },
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(start = 14.dp, end = 16.dp, top = 16.dp, bottom = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CircleIconButton(Icons.Outlined.ChevronLeft, onDismiss, contentDescription = "Nazad")
                        Spacer(Modifier.size(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                title,
                                style = MaterialTheme.typography.titleLarge,
                                color = AppColors.textPrimary,
                                fontWeight = FontWeight.Bold,
                            )
                            if (subtitle != null) {
                                Text(
                                    subtitle,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textMuted,
                                )
                            }
                        }
                    }
                    content()
                    // Keep the final action comfortably above both gesture and
                    // three-button navigation. A fixed inset is still needed on
                    // gesture devices where navigationBarsPadding can be tiny.
                    Spacer(Modifier.height(16.dp).navigationBarsPadding())
                }
            }
        }
    }
}
