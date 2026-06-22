
package rs.tapizlms.app.ui.home

import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Campaign
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.core.DateFormat
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.ChipTone
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.NoticeBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StatusChip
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
    onOpenNews: () -> Unit,
    onGoScores: () -> Unit,
    onSearch: () -> Unit,
    vm: HomeViewModel = hiltViewModel(),
    newsVm: rs.tapizlms.app.ui.news.NewsViewModel = hiltViewModel(),
    scoresVm: rs.tapizlms.app.ui.scores.ScoresViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val newsState by newsVm.state.collectAsStateWithLifecycle()
    val scoresState by scoresVm.state.collectAsStateWithLifecycle()
    var selectedDay by remember { mutableStateOf(LocalDate.now()) }
    var monthExpanded by remember { mutableStateOf(false) }
    var handledInitialResume by rememberSaveable { mutableStateOf(false) }

    // Refresh whenever the screen comes back to the foreground (e.g. after a QR
    // check-in) so newly recorded attendance shows up without a manual reload.
    LifecycleResumeEffect(Unit) {
        if (handledInitialResume) vm.refresh() else handledInitialResume = true
        onPauseOrDispose { }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::pullRefresh) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 50.dp, bottom = 116.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            AppTopBar(
                userName = displayName,
                notificationCount = notificationCount,
                onSearch = onSearch,
                onNotifications = onNotifications,
                onAvatar = onAvatar,
            )
        }
        state.error?.let { message -> item { ErrorBanner(message) } }
        state.notice?.let { message -> item { NoticeBanner(message) } }
        item {
            Column {
                Text(greetingEyebrow(), style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(3.dp))
                Text(displayName, style = MaterialTheme.typography.headlineLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(2.dp))
                Text(todayLabel(), style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
        }

        // At-a-glance overview: attendance ring + key counts. Gives the dashboard
        // life and surfaces the student's standing without opening a subject.
        item {
            // Cross-fade the skeleton into the live overview so the dashboard's
            // focal card settles in rather than popping.
            Crossfade(targetState = state.loading, animationSpec = tween(Motion.Normal), label = "overviewSwap") { loading ->
                if (loading) {
                    SkeletonList(count = 1)
                } else {
                    OverviewCard(
                        attended = state.attendedTotal,
                        sessions = state.sessionsTotal,
                        subjects = state.subjects.size,
                    )
                }
            }
        }

        // Latest recorded activity — the most recent session, with a relative day
        // ("danas" / "pre 3 dana") so the dashboard always shows what just happened.
        if (!state.loading) {
            state.latestActivity?.let { latest ->
                item { LatestActivityCard(latest) { onOpenSubject(latest.subject) } }
            }
        }

        // Per-subject attendance bars with a low-attendance warning, so the student
        // can spot a subject approaching the absence limit at a glance.
        if (!state.loading && state.perSubjectAttendance.any { it.total > 0 }) {
            item {
                SectionHeader("Prisustvo po predmetu", Icons.Outlined.CheckCircle, modifier = Modifier.fillMaxWidth()) {
                    if (state.atRiskCount > 0) {
                        StatusChip("${state.atRiskCount} u riziku", ChipTone.Danger)
                    }
                }
            }
            item { AttendanceBars(state.perSubjectAttendance) { onOpenSubject(it) } }
        }

        // Scores preview — a compact tap-through to "Moji poeni" so grades are one
        // tap from the dashboard. Uses the cached score-subjects list (no per-sheet
        // fetch here), and only appears once there's something to show.
        val scoreSubjects = scoresState.subjects
        val sheetCount = scoreSubjects.sumOf { it.sheets.size }
        if (!scoresState.loading && scoreSubjects.isNotEmpty()) {
            item {
                ScoresPreviewCard(
                    subjects = scoreSubjects.size,
                    sheets = sheetCount,
                    onClick = onGoScores,
                )
            }
        }

        // Quick shortcuts — Skener / Moji poeni / Predmeti / Prisustvo (2×2).
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction("Skener", Icons.Outlined.QrCodeScanner, Modifier.weight(1f), onScan)
                    QuickAction("Moji poeni", Icons.Outlined.EmojiEvents, Modifier.weight(1f), onGoScores)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction("Predmeti", Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onGoSubjects)
                    QuickAction("Prisustvo", Icons.Outlined.CheckCircle, Modifier.weight(1f), onGoAttendance)
                }
            }
        }

        // Calendar + agenda
        item {
            SectionHeader("Raspored", Icons.Outlined.CalendarMonth, modifier = Modifier.fillMaxWidth()) {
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

        when {
            state.loading -> item { SkeletonList(count = 2) }
            else -> {
                val dayAgenda = state.agenda.filter { sameDay(it.recordedAt, selectedDay) }
                if (dayAgenda.isEmpty()) {
                    item {
                        GlassCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "Nema evidentiranih sesija za ovaj dan.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                        }
                    }
                } else {
                    items(dayAgenda, key = { "${it.subject.id}-${it.sessionId}" }) { item ->
                        AgendaCard(item) { onOpenSubject(item.subject) }
                    }
                }
            }
        }

        // Enrolled subjects shortcut list
        item {
            SectionHeader("Moji predmeti", Icons.AutoMirrored.Outlined.MenuBook)
        }
        when {
            state.loading -> item { SkeletonList(count = 3) }
            state.subjects.isEmpty() -> item { EmptyState("Nema upisanih predmeta") }
            else -> items(state.subjects, key = { it.id }) { subject ->
                SubjectRow(subject) { onOpenSubject(subject) }
            }
        }

        // Ecosystem news — latest post as a preview, tap-through to the full list.
        val latestNews = newsState.items.firstOrNull()
        if (latestNews != null) {
            item {
                SectionHeader("Novosti", Icons.Outlined.Campaign, modifier = Modifier.fillMaxWidth()) {
                    if (newsState.items.size > 1) {
                        Text(
                            "Sve",
                            style = MaterialTheme.typography.labelLarge,
                            color = AppColors.primary,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.clickableNoRipple(onOpenNews),
                        )
                    }
                }
            }
            item {
                rs.tapizlms.app.ui.news.NewsCard(latestNews, expanded = false, onClick = onOpenNews)
            }
        }
    }
    }
}
