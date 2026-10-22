package rs.tapizlabs.lms.ui.accountaccess

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.automirrored.outlined.Login
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.core.matchesSearch
import rs.tapizlabs.lms.data.model.DeviceSession
import rs.tapizlabs.lms.data.model.SignInEvent
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun AccountAccessScreen(onBack: () -> Unit, vm: AccountAccessViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val t = s.accountAccess
    val toast = LocalToast.current
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { vm.resume() }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    LaunchedEffect(state.mutationError) { state.mutationError?.let { toast.error(it) } }
    val sessions = remember(state.sessions, state.query, t) { state.sessions.filter { matchesSearch(state.query, t.deviceName(it.clientName), if (it.isCurrent) t.current else "") } }
    val history = remember(state.events, state.query, t) { state.events.filter { matchesSearch(state.query, t.deviceName(it.device), it.ipPrefix.orEmpty(), t.methods[it.method] ?: t.otherMethod) } }
    Box(Modifier.fillMaxSize().systemBarsPadding()) {
        LazyColumn(Modifier.fillMaxSize().testTag("account-access-list"),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item("header") {
                StatusStylePageHeaderRow(t.title, onBack = onBack, subtitle = t.hint, trailing = {
                    CircleIconButton(Icons.Outlined.Refresh, vm::refresh, contentDescription = t.refresh, modifier = Modifier.testTag("account-access-refresh"))
                })
            }
            item("tabs") {
                SegmentedTabs(listOf(SegmentTab(t.devices, Icons.Outlined.Devices), SegmentTab(t.history, Icons.Outlined.History)),
                    selectedIndex = if (state.historyTab) 1 else 0, onSelect = { vm.selectTab(it == 1) })
            }
            item("search") { InlineSearchField(state.query, vm::query, t.search, Modifier.testTag("account-access-search")) }
            when {
                state.loading -> item("loading") { SkeletonList(3) }
                state.error != null -> item("error") {
                    ErrorBanner(state.error!!)
                    GlassGhostButton(s.actionRetry, vm::refresh, icon = Icons.Outlined.Refresh)
                }
                state.historyTab -> {
                    if (history.isEmpty()) item("empty") {
                        EmptyState(if (state.query.isBlank()) t.emptyHistory else s.searchNoResultsTitle,
                            if (state.query.isBlank()) t.hint else s.searchNoResultsSubtitle, icon = Icons.Outlined.History)
                    }
                    items(history, key = { "event:${it.id}" }) { event -> SignInCard(event) }
                }
                else -> {
                    if (state.canRevokeOthers) item("others") {
                        GlassDangerButton(t.signOutOthers, vm::askOthers, enabled = !state.busy, icon = Icons.AutoMirrored.Outlined.Logout,
                            modifier = Modifier.fillMaxWidth().testTag("account-access-revoke-others"))
                    }
                    if (sessions.isEmpty()) item("empty") {
                        EmptyState(if (state.query.isBlank()) t.emptySessions else s.searchNoResultsTitle,
                            if (state.query.isBlank()) t.hint else s.searchNoResultsSubtitle, icon = Icons.Outlined.DevicesOther)
                    }
                    items(sessions, key = { "session:${it.id}" }) { session -> SessionCard(session, !state.busy, { vm.ask(session) }) }
                }
            }
        }
    }
    val target = state.target
    DestructiveConfirmationOverlay(
        visible = state.pending != null && !state.sessionsLoading && state.sessionsError == null && (state.pending == AccountAccessViewModel.OTHERS || target != null),
        title = when { state.pending == AccountAccessViewModel.OTHERS -> t.signOutOthers; target?.isCurrent == true -> t.signOutCurrent; else -> t.signOut },
        message = when { state.pending == AccountAccessViewModel.OTHERS -> t.confirmOthers; target?.isCurrent == true -> t.confirmCurrent; else -> t.confirmSingle(t.deviceName(target?.clientName)) },
        confirmText = s.actionLogout, onConfirm = vm::confirm, onDismiss = vm::dismiss, loading = state.busy,
    )
}

@Composable
private fun SessionCard(session: DeviceSession, enabled: Boolean, onRevoke: () -> Unit) {
    val t = LocalStrings.current.accountAccess
    ContentCard(Modifier.testTag("account-session:${session.id}")) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Icon(if (session.clientName.orEmpty().contains("Android", true) || session.clientName.orEmpty().contains("Mobile", true)) Icons.Outlined.Smartphone else Icons.Outlined.Laptop,
                null, tint = AppColors.textMuted)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(t.deviceName(session.clientName), style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary, maxLines = 3, overflow = TextOverflow.Ellipsis)
                if (session.isCurrent) StatusChip(t.current)
            }
        }
        MetadataRow(Icons.Outlined.Schedule, "${t.lastSeen}: ${DateFormat.localDateTime(session.lastSeenAt)}")
        MetadataRow(Icons.AutoMirrored.Outlined.Login, "${t.created}: ${DateFormat.localDateTime(session.createdAt)}")
        MetadataRow(Icons.Outlined.Event, "${t.expires}: ${DateFormat.localDateTime(session.expiresAt)}")
        GlassDangerButton(if (session.isCurrent) t.signOutCurrent else t.signOut, onRevoke,
            enabled = enabled, icon = Icons.AutoMirrored.Outlined.Logout, modifier = Modifier.fillMaxWidth().testTag("account-revoke:${session.id}"))
    }
}

@Composable
private fun SignInCard(event: SignInEvent) {
    val t = LocalStrings.current.accountAccess
    ContentCard(Modifier.testTag("account-sign-in:${event.id}")) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
            val mobile = event.device == "Tapiz aplikacija" || event.device.orEmpty().contains("Android", true) || event.device.orEmpty().contains("iOS", true)
            Icon(if (event.isNewDevice) Icons.Outlined.NewReleases else if (mobile) Icons.Outlined.Smartphone else Icons.Outlined.DevicesOther,
                null, tint = if (event.isNewDevice) AppColors.warning else AppColors.textMuted)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(t.deviceName(event.device), color = AppColors.textPrimary, style = MaterialTheme.typography.titleMedium)
                Text(if (event.isNewDevice) t.newDevice else t.knownDevice,
                    color = if (event.isNewDevice) AppColors.warning else AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
            }
        }
        MetadataRow(Icons.Outlined.Schedule, DateFormat.localDateTime(event.createdAt))
        MetadataRow(Icons.Outlined.Key, t.methods[event.method] ?: t.otherMethod)
        event.ipPrefix?.takeIf(String::isNotBlank)?.let { MetadataRow(Icons.Outlined.Shield, "${t.network}: $it") }
    }
}
