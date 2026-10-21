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
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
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
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.LoadMoreButton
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
    onOpen: (Notification) -> Unit = {},
    vm: NotificationsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    // Reload each time it opens so the list (and the bell badge) are fresh.
    LaunchedEffect(visible) { if (visible) vm.load() }

    rs.tapizlabs.lms.ui.components.SheetOverlay(visible, strings.notificationsTitle, onDismiss, icon = Icons.Outlined.NotificationsNone) {
        if (state.unread > 0) GlassGhostButton(strings.notificationsMarkAllReadAction, vm::markAllRead, icon = Icons.Outlined.DoneAll, modifier = Modifier.padding(horizontal = 20.dp))
        LazyColumn(modifier = Modifier.weight(1f).fillMaxWidth(), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            state.error?.let { item { ErrorBanner(it); GlassGhostButton(strings.actionRetry, vm::refresh) } }
            when {
                state.loading -> item { SkeletonList(4) }
                state.items.isEmpty() && state.error == null -> item { EmptyState(strings.notificationsEmptyTitle, strings.notificationsEmptySubtitle, Icons.Outlined.NotificationsNone) }
                else -> {
                    items(state.items, key = { it.id }) { n -> NotificationCard(n) { if (!n.isRead) vm.markRead(n.id); onOpen(n) } }
                    if (state.hasMore) item { LoadMoreButton(state.loadingMore, vm::loadMore) }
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
