package rs.tapizlabs.lms.ui.notifications

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Notification
import rs.tapizlabs.lms.ui.components.BackArrowButton
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Notifications as a bottom-sheet overlay (not a full route): a dimmed,
 * blurred backdrop with a panel that slides up from the bottom, a drag handle,
 * a header with the unread "mark all" action, and the scrollable list. Tapping
 * the scrim or swiping away dismisses it. Matches the search command palette's
 * overlay language.
 */
@Composable
fun NotificationsOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    vm: NotificationsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    // Reload each time it opens so the list (and the bell badge) are fresh.
    LaunchedEffect(visible) { if (visible) vm.load() }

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
                enter = slideInVertically(Motion.offsetSpring) { it } +
                    fadeIn(Motion.enterTween(Motion.Normal)),
                exit = slideOutVertically(Motion.exitTween(Motion.Normal)) { it } +
                    fadeOut(Motion.exitTween(Motion.Fast)),
                modifier = Modifier.align(Alignment.BottomCenter),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .fillMaxHeight(0.82f)
                        .clip(RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp))
                        .background(AppColors.card)
                        .clickableNoRipple { /* consume taps inside the sheet */ },
                ) {
                    // Header: back arrow + title + "mark all read". No drag handle —
                    // the back arrow and tapping outside both dismiss the sheet.
                    // The sheet sits below the status bar already, so content starts
                    // right at the top edge (no status-bar padding gap).
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(start = 14.dp, end = 16.dp, top = 16.dp, bottom = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        BackArrowButton(onDismiss)
                        Spacer(Modifier.size(12.dp))
                        Text(
                            strings.notificationsTitle,
                            style = MaterialTheme.typography.titleLarge,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.weight(1f),
                        )
                        if (state.unread > 0) {
                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(AppColors.accentSoft)
                                    .clickableNoRipple(vm::markAllRead)
                                    .padding(horizontal = 12.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Outlined.DoneAll, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(6.dp))
                                Text(strings.notificationsMarkAllReadAction, style = MaterialTheme.typography.labelLarge, color = AppColors.primary, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxWidth(),
                        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 28.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        state.error?.let { item { ErrorBanner(it) } }
                        when {
                            state.loading -> item { SkeletonList(count = 4) }
                            state.items.isEmpty() && state.error == null -> item {
                                Box(Modifier.fillMaxWidth().padding(vertical = 24.dp), contentAlignment = Alignment.Center) {
                                    EmptyState(
                                        strings.notificationsEmptyTitle,
                                        strings.notificationsEmptySubtitle,
                                        icon = Icons.Outlined.NotificationsNone,
                                    )
                                }
                            }
                            else -> {
                                items(state.items, key = { it.id }) { n ->
                                    NotificationCard(n, onClick = { if (!n.isRead) vm.markRead(n.id) })
                                }
                                item {
                                    AnimatedVisibility(visible = state.hasMore) {
                                        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                                            TextButton(onClick = vm::loadMore) {
                                                if (state.loadingMore) {
                                                    CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
                                                } else {
                                                    Icon(Icons.Outlined.ExpandMore, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
                                                }
                                                Spacer(Modifier.size(6.dp))
                                                Text(
                                                    if (state.loadingMore) strings.notificationsLoadingMoreLabel else strings.notificationsLoadMoreAction,
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = AppColors.primary,
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(16.dp).navigationBarsPadding())
                }
            }
        }
    }
}

@Composable
private fun NotificationCard(n: Notification, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.Top) {
            // Unread dot vs. a calm placeholder so rows stay aligned.
            Box(
                modifier = Modifier
                    .padding(top = 6.dp)
                    .size(8.dp)
                    .clip(CircleShape)
                    .background(if (n.isRead) AppColors.stroke else AppColors.primary),
            )
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                n.subject?.name?.takeIf { it.isNotBlank() }?.let { subject ->
                    Text(
                        subject,
                        style = MaterialTheme.typography.labelLarge,
                        color = AppColors.primary,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                    )
                    Spacer(Modifier.size(2.dp))
                }
                Text(
                    n.message,
                    style = MaterialTheme.typography.bodyLarge,
                    color = if (n.isRead) AppColors.textSecondary else AppColors.textPrimary,
                    fontWeight = if (n.isRead) FontWeight.Normal else FontWeight.Medium,
                )
                n.createdAt?.let { iso ->
                    Spacer(Modifier.size(4.dp))
                    Text(
                        rs.tapizlabs.lms.core.DateFormat.dateTime(iso),
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textMuted,
                    )
                }
            }
        }
    }
}
