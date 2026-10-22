package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.DarkColors
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Generic bottom-sheet overlay (dimmed + slide-up panel) matching the
 * Tapiz Boards sheet chrome: a grey drag-handle pill at the top (tap the scrim
 * to dismiss); taps inside the panel are consumed. Set [showBackArrow] only
 * when this sheet is itself a drill-down the user needs to step back out of
 * (e.g. a QR code detail opened from a list of QR codes) — most sheets are a
 * single dead-end surface and don't need it. Extracted from NotificationsOverlay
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
    heightFraction: Float? = 0.80f,
    /** Show a back arrow next to the title, for sheets that are a drill-down step (e.g. list → detail). */
    showBackArrow: Boolean = false,
    /** Round icon chip shown before the title, matching the Tapiz Boards sheet header. */
    icon: ImageVector? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    androidx.activity.compose.BackHandler(enabled = visible, onBack = onDismiss)
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(Motion.enterTween(Motion.Normal)),
        exit = fadeOut(Motion.exitTween(Motion.Normal)),
    ) {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .imePadding()
                // Web scrim: ink-000 at 45% (dark) — always the dark-mode ink
                // canvas colour regardless of the active theme, so a scrim stays
                // dark in both light and dark mode. Read from DarkColors (not
                // AppColors.surfaceInverse, which flips to white in dark mode)
                // so it re-skins with the palette instead of freezing this hex.
                // Stable scrim: avoid filtering the full screen during the panel animation.
                .background(DarkColors.canvasTop.copy(alpha = 0.45f))
                .clickableNoRipple(onDismiss),
        ) {
            Column(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .animateEnterExit(
                            enter = slideInVertically(Motion.enterTween(Motion.Slow)) { it },
                            exit = slideOutVertically(Motion.exitTween(Motion.Normal)) { it },
                        )
                        .fillMaxWidth()
                        // Fixed fraction, or wrap to content (e.g. the compact QR
                        // scanner sheet) when heightFraction is null.
                        .then(if (heightFraction != null) Modifier.height(maxHeight * heightFraction.coerceIn(0.2f, 0.80f)) else Modifier.heightIn(max = maxHeight * 0.80f))
                        .clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
                        .background(AppColors.card)
                        // Web modal/side-panel: flat opaque surface, no shadow —
                        // only a 1px strong border marks its edge.
                        .border(
                            width = 1.dp,
                            color = AppColors.strokeStrong,
                            shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp),
                        )
                        .clickableNoRipple { /* consume taps inside the sheet */ },
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 12.dp),
                        contentAlignment = Alignment.TopCenter,
                    ) {
                        Box(
                            modifier = Modifier
                                .size(width = 36.dp, height = 4.dp)
                                .clip(RoundedCornerShape(999.dp))
                                .background(AppColors.stroke),
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(
                            start = if (showBackArrow) 14.dp else 20.dp,
                            end = 16.dp,
                            top = 12.dp,
                            bottom = 8.dp,
                        ),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        if (showBackArrow) {
                            BackArrowButton(onDismiss)
                            Spacer(Modifier.size(12.dp))
                        }
                        if (icon != null) {
                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(AppColors.surfaceInverse),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = null,
                                    tint = AppColors.textInverse,
                                    modifier = Modifier.size(22.dp),
                                )
                            }
                            Spacer(Modifier.size(14.dp))
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                title,
                                style = MaterialTheme.typography.headlineMedium,
                                color = AppColors.textPrimary,
                                fontWeight = FontWeight.Normal,
                                maxLines = 3,
                                overflow = TextOverflow.Ellipsis,
                            )
                            if (subtitle != null) {
                                Text(
                                    subtitle,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textMuted,
                                )
                            }
                        }
                        androidx.compose.material3.IconButton(onClick = onDismiss, modifier = Modifier.size(44.dp)) {
                            Icon(androidx.compose.material.icons.Icons.Outlined.Close, rs.tapizlabs.lms.ui.i18n.LocalStrings.current.actionClose, tint = AppColors.textSecondary)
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
