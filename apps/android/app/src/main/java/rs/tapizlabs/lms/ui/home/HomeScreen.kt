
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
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
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.NoticeBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.LocalChromeHazeState
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import java.time.LocalDate

@Composable
fun HomeScreen(
    displayName: String,
    notificationCount: Int,
    onOpenSubject: (Subject) -> Unit,
    onGoSubjects: () -> Unit,
    onGoAttendance: () -> Unit,
    onNotifications: () -> Unit,
    onAvatar: () -> Unit,
    onGoScores: () -> Unit,
    onGoCalendar: () -> Unit,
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

    Refreshable(refreshing = state.refreshing, onRefresh = vm::pullRefresh) {
    // A real Scaffold measures topBar itself and hands the content the exact
    // padding it needs — no more manually guessing/measuring the header's
    // height (that approach kept drifting from the header's real size across
    // devices/status-bar heights; same pattern Tapiz Boards uses, 2026-07-04).
    androidx.compose.material3.Scaffold(
        containerColor = Color.Transparent,
        contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
        topBar = {
            FrostedTopBar(dashboardHazeState) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 20.dp, vertical = 8.dp),
            ) {
                AppTopBar(
                    title = "Tapiz LMS",
                    subtitle = null,
                    userName = displayName,
                    notificationCount = notificationCount,
                    onSearch = onSearch,
                    onNotifications = onNotifications,
                    onAvatar = onAvatar,
                )
            }
            }
        },
    ) { innerPadding ->
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(dashboardHazeState),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp,
            top = innerPadding.calculateTopPadding() + 12.dp,
            bottom = 116.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            rs.tapizlabs.lms.ui.components.DashboardHero(
                greeting = greetingEyebrow(), name = displayName, date = todayLabel(),
            )
        }
        state.error?.let { message -> item { ErrorBanner(message) } }
        state.notice?.let { message -> item { NoticeBanner(message) } }

        // While the dashboard's data loads, show one full-page skeleton (not a
        // half-built layout) so the whole screen settles in together.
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

        // Quick shortcuts — Moji poeni / Predmeti / Prisustvo. "Skener" was dropped
        // (2026-07-10 design audit): it duplicated the Prisustvo tab's own Skener
        // sub-tab, the same scan flow one tap away via the bottom nav.
        item { SectionHeader(strings.homeSectionQuickActions, Icons.Outlined.QrCodeScanner) }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction(strings.homeQuickActionMyScores, Icons.Outlined.EmojiEvents, Modifier.weight(1f), onClick = onGoScores)
                    QuickAction(strings.homeQuickActionSubjects, Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onClick = onGoSubjects)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction(strings.homeQuickActionAttendance, Icons.Outlined.CheckCircle, Modifier.weight(1f), onClick = onGoAttendance)
                    QuickAction(strings.homeQuickActionCalendar, Icons.Outlined.CalendarMonth, Modifier.weight(1f), onClick = onGoCalendar)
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
    }
    }
    }
}
