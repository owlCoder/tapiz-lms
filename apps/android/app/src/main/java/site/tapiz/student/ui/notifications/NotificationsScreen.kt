package site.tapiz.student.ui.notifications

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.Notification
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.Refreshable
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors

@Composable
fun NotificationsScreen(
    onBack: () -> Unit,
    vm: NotificationsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    LifecycleResumeEffect(Unit) {
        vm.load()
        onPauseOrDispose { }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            AppTopBar(
                onBack = onBack,
                title = "Obaveštenja",
            )
        }

        // "Mark all read" action shown only when there's something unread.
        if (state.unread > 0) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickableNoRipple(vm::markAllRead),
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        Icons.Outlined.DoneAll,
                        contentDescription = null,
                        tint = AppColors.primary,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(Modifier.size(6.dp))
                    Text(
                        "Označi sve kao pročitano",
                        style = MaterialTheme.typography.labelLarge,
                        color = AppColors.primary,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
            }
        }

        state.error?.let { item { ErrorBanner(it) } }

        when {
            state.loading -> item { SkeletonList(count = 4) }
            state.items.isEmpty() && state.error == null -> item {
                EmptyState("Nema obaveštenja", "Ovde će se pojaviti poruke sa tvojih predmeta.")
            }
            else -> items(state.items, key = { it.id }) { n ->
                NotificationCard(n, onClick = { if (!n.isRead) vm.markRead(n.id) })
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
                    Spacer(Modifier.height(2.dp))
                }
                Text(
                    n.message,
                    style = MaterialTheme.typography.bodyLarge,
                    color = if (n.isRead) AppColors.textSecondary else AppColors.textPrimary,
                    fontWeight = if (n.isRead) FontWeight.Normal else FontWeight.Medium,
                )
                n.createdAt?.let { iso ->
                    Spacer(Modifier.height(4.dp))
                    Text(
                        formatNotificationDate(iso),
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textMuted,
                    )
                }
            }
        }
    }
}

/** Renders the ISO timestamp as a short `dd.MM.yyyy. HH:mm`, or the raw prefix. */
private fun formatNotificationDate(iso: String): String {
    // Backend sends ISO-8601 with timezone; show date + time without pulling in a
    // heavy date lib. Falls back to the date prefix if parsing the time fails.
    val date = iso.take(10)
    val parts = date.split("-")
    val day = if (parts.size == 3) "${parts[2]}.${parts[1]}.${parts[0]}." else date
    val time = iso.drop(11).take(5)
    return if (time.length == 5) "$day $time" else day
}
