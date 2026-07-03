
package rs.tapizlabs.lms.ui.home

import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.zIndex
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.NoticeBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.LocalChromeHazeState
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SessionLoadingScreen
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.TopBarScrim
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import java.time.LocalDate

@Composable
fun HomeScreen(
    displayName: String,
    notificationCount: Int,
    onOpenSubject: (Subject) -> Unit,
    onScan: () -> Unit,
    onGoSubjects: () -> Unit,
    onGoAttendance: () -> Unit,
    onNotifications: () -> Unit,
    onAvatar: () -> Unit,
    onGoScores: () -> Unit,
    onSearch: () -> Unit,
    vm: HomeViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    var selectedDay by remember { mutableStateOf(LocalDate.now()) }
    var monthExpanded by remember { mutableStateOf(false) }
    var handledInitialResume by rememberSaveable { mutableStateOf(false) }
    val dashboardHazeState = LocalChromeHazeState.current ?: remember { HazeState() }

    // Refresh whenever the screen comes back to the foreground (e.g. after a QR
    // check-in) so newly recorded attendance shows up without a manual reload.
    LifecycleResumeEffect(Unit) {
        if (handledInitialResume) vm.refresh() else handledInitialResume = true
        onPauseOrDispose { }
    }

    // First-ever load this session (nothing fetched yet): the brand pulse screen,
    // not the skeleton — the skeleton is reserved for re-loads of an already-seen
    // dashboard (e.g. resume-refresh) so it doesn't flash on cold start.
    if (state.loading && state.subjects.isEmpty()) {
        SessionLoadingScreen()
        return
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::pullRefresh) {
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(dashboardHazeState),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 132.dp, bottom = 116.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        state.error?.let { message -> item { ErrorBanner(message) } }
        state.notice?.let { message -> item { NoticeBanner(message) } }

        // Any other loading pass (e.g. loadJob retriggered while data already
        // exists) still gets the in-place skeleton, not the full pulse screen.
        if (state.loading) {
            item { SkeletonList(count = 6) }
            return@LazyColumn
        }

        // Recent activity — the most recent session, with a relative day
        // ("danas" / "pre 3 dana") so the dashboard always shows what just happened.
        state.latestActivity?.let { latest ->
            item { SectionHeader(strings.homeSectionActivity, Icons.Outlined.History) }
            item { LatestActivityCard(latest) { onOpenSubject(latest.subject) } }
        }

        // Per-subject attendance — horizontal progress bars are the dashboard's main
        // chart (the donut overview lives on the Prisustvo tab, so the two screens
        // don't repeat the same graphic).
        val withData = state.perSubjectAttendance.filter { it.total > 0 }
        if (withData.isNotEmpty()) {
            item {
                SectionHeader(strings.homeSectionAttendanceBySubject, Icons.Outlined.CheckCircle, modifier = Modifier.fillMaxWidth()) {
                    if (state.atRiskCount > 0) {
                        StatusChip(strings.homeAtRiskCountFormat(state.atRiskCount), ChipTone.Danger)
                    }
                }
            }
            item { AttendanceBars(withData) { onOpenSubject(it) } }
        }

        // Quick shortcuts — Skener / Moji poeni / Predmeti / Prisustvo (2×2).
        item { SectionHeader(strings.homeSectionQuickActions, Icons.Outlined.QrCodeScanner) }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction(strings.homeQuickActionScan, Icons.Outlined.QrCodeScanner, Modifier.weight(1f), onClick = onScan)
                    QuickAction(strings.homeQuickActionMyScores, Icons.Outlined.EmojiEvents, Modifier.weight(1f), onClick = onGoScores)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction(strings.homeQuickActionSubjects, Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onClick = onGoSubjects)
                    QuickAction(strings.homeQuickActionAttendance, Icons.Outlined.CheckCircle, Modifier.weight(1f), onClick = onGoAttendance)
                }
            }
        }

        // Calendar + agenda
        item {
            SectionHeader(strings.homeSectionSchedule, Icons.Outlined.CalendarMonth, modifier = Modifier.fillMaxWidth()) {
                ExpandToggle(expanded = monthExpanded, onToggle = { monthExpanded = !monthExpanded })
            }
        }
        item {
            val marked = remember(state.agenda) {
                state.agenda.mapNotNull { DateFormat.localDate(it.recordedAt) }.toSet()
            }
            // Smoothly cross-fade + expand between the week strip and the month grid.
            AnimatedContent(
                targetState = monthExpanded,
                transitionSpec = {
                    (fadeIn(tween(220)) + expandVertically(tween(260)))
                        .togetherWith(fadeOut(tween(160)) + shrinkVertically(tween(220)))
                },
                label = "calendarExpand",
            ) { expanded ->
                if (expanded) {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        MonthCalendar(selected = selectedDay, onSelect = { selectedDay = it }, markedDays = marked)
                    }
                } else {
                    CalendarStrip(selected = selectedDay, onSelect = { selectedDay = it })
                }
            }
        }

        run {
                val dayAgenda = state.agenda.filter { sameDay(it.recordedAt, selectedDay) }
                if (dayAgenda.isEmpty()) {
                    item {
                        GlassCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                strings.homeNoSessionsForDay,
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                        }
                    }
                } else {
                    items(dayAgenda, key = { "${it.subject.id}-${it.sessionId}" }) { item ->
                        Box(Modifier.animateItem()) {
                            AgendaCard(item) { onOpenSubject(item.subject) }
                        }
                    }
                }
        }

    }

    TopBarScrim(
        modifier = Modifier.align(Alignment.TopCenter),
        height = 116.dp,
        hazeState = dashboardHazeState,
    )
    Box(
        modifier = Modifier
            .align(Alignment.TopStart)
            .fillMaxWidth()
            .padding(horizontal = 20.dp)
            .statusBarsPadding()
            .padding(vertical = 8.dp)
            .zIndex(2f),
    ) {
        AppTopBar(
            title = displayName,
            subtitle = todayLabel(),
            userName = displayName,
            notificationCount = notificationCount,
            onSearch = onSearch,
            onNotifications = onNotifications,
            onAvatar = onAvatar,
        )
    }
    }
    }
}
