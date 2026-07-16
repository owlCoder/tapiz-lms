package rs.tapizlabs.lms.ui.assistant.reports

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Insights
import androidx.compose.material.icons.outlined.PersonOff
import androidx.compose.material.icons.outlined.Warning
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.LowestSession
import rs.tapizlabs.lms.data.model.SessionAttendanceEntry
import rs.tapizlabs.lms.data.model.StudentAtRisk
import rs.tapizlabs.lms.data.model.SubjectReport
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.NoticeBanner
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusStylePageHeaderRow
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Threshold above which avg attendance reads as "good" (mint) rather than "at risk" (coral) — matches web's `>= 50` rule in `SubjectReportCard`. */
private const val GOOD_ATTENDANCE_THRESHOLD_PCT = 50

/** Per-card sub-tab inside an expanded [SubjectReportEntry] — overview turnout vs. the at-risk student list. */
private enum class SubjectReportTab { OVERVIEW, AT_RISK }

/**
 * Assistant Reports — periodic (weekly/monthly) attendance reports across all of the
 * assistant's subjects, surfacing at-risk students and the lowest-attendance sessions.
 * Mirrors web's `pages/assistant/analitika/ReportsPage.tsx` (`ReportsTab` +
 * `SubjectReportCard`), adapted to auto-load-on-mount (this app's list-screen norm)
 * instead of web's manual "generate" button, and to a two-tab expanded body via
 * [SegmentedTabs] instead of web's custom segmented buttons. The session-type filter
 * chip row from web is intentionally out of scope for this first cut.
 */
@Composable
fun AssistantReportsScreen(
    onBack: () -> Unit,
    vm: AssistantReportsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    Box(Modifier.fillMaxSize().systemBarsPadding()) {
        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                item("header") {
                    StatusStylePageHeaderRow(
                        title = strings.assistantReportsTitle,
                        subtitle = strings.assistantReportsSubtitle,
                        onBack = onBack,
                        modifier = Modifier.padding(bottom = 8.dp),
                    )
                }

                item("info") { NoticeBanner(strings.assistantReportsInfoBanner) }

                state.error?.let { item("error") { ErrorBanner(it) } }

                item("tabs") {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab(strings.assistantReportPeriodWeekly, Icons.Outlined.CalendarMonth),
                            SegmentTab(strings.assistantReportPeriodMonthly, Icons.Outlined.CalendarMonth),
                        ),
                        selectedIndex = if (state.period == ReportPeriod.MONTHLY) 1 else 0,
                        onSelect = { vm.selectPeriod(if (it == 1) ReportPeriod.MONTHLY else ReportPeriod.WEEKLY) },
                    )
                }

                if (!state.loading && state.totalAtRisk > 0) {
                    item("at-risk-total") {
                        NoticeBanner(strings.assistantReportsAtRiskTotalFormat(state.totalAtRisk))
                    }
                }

                when {
                    state.loading -> item("skeleton") { SkeletonList(count = 4) }
                    state.reports.isEmpty() -> item("empty") {
                        EmptyState(strings.assistantReportsEmptyTitle, strings.assistantReportsEmptySubtitle, icon = Icons.Outlined.Insights)
                    }
                    else -> items(state.reports, key = { it.subjectId }) { report ->
                        SubjectReportEntry(
                            report = report,
                            expanded = report.subjectId in state.expandedSubjectIds,
                            onToggle = { vm.toggleExpand(report.subjectId) },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SubjectReportEntry(
    report: SubjectReport,
    expanded: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    var activeTab by remember(report.subjectId) { mutableIntStateOf(SubjectReportTab.OVERVIEW.ordinal) }

    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onToggle) {
        Column {
            SubjectReportHeader(report, expanded)

            if (expanded) {
                Column(modifier = Modifier.padding(top = 14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab(strings.assistantReportTabOverview, Icons.Outlined.Insights),
                            SegmentTab(
                                strings.assistantReportTabAtRisk,
                                Icons.Outlined.Warning,
                                count = report.studentsAtRisk.size.takeIf { it > 0 },
                            ),
                        ),
                        selectedIndex = activeTab,
                        onSelect = { activeTab = it },
                    )

                    when (SubjectReportTab.entries[activeTab]) {
                        SubjectReportTab.OVERVIEW -> OverviewTabContent(report, strings)
                        SubjectReportTab.AT_RISK -> AtRiskTabContent(report.studentsAtRisk, strings)
                    }
                }
            }
        }
    }
}

@Composable
private fun SubjectReportHeader(report: SubjectReport, expanded: Boolean) {
    val strings = LocalStrings.current
    val avgColor = if (report.avgAttendancePct >= GOOD_ATTENDANCE_THRESHOLD_PCT) AppColors.mint else AppColors.coral

    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(AppColors.accentSoft)
                        .padding(horizontal = 8.dp, vertical = 2.dp),
                ) {
                    Text(report.subjectCode, style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.size(8.dp))
                Text(
                    report.subjectName,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                )
            }
            Text(
                listOfNotNull(
                    report.academicYear.ifBlank { null },
                    strings.assistantReportEnrolledSessionsFormat(report.enrolledCount, report.totalSessions),
                ).joinToString(" · "),
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textMuted,
                maxLines = 1,
            )
        }

        Column(horizontalAlignment = Alignment.End) {
            Text("${report.avgAttendancePct}%", style = MaterialTheme.typography.titleMedium, color = avgColor, fontWeight = FontWeight.Bold)
            if (report.studentsAtRisk.isNotEmpty()) {
                Text(
                    strings.assistantReportAtRiskCountFormat(report.studentsAtRisk.size),
                    style = MaterialTheme.typography.labelSmall,
                    color = AppColors.coral,
                )
            }
        }
        Spacer(Modifier.size(8.dp))
        androidx.compose.material3.Icon(
            if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
            contentDescription = null,
            tint = AppColors.textMuted,
        )
    }
}

@Composable
private fun OverviewTabContent(report: SubjectReport, strings: Strings) {
    if (report.sessionAttendance.isEmpty()) {
        EmptyState(strings.assistantReportNoSessionsTitle, icon = Icons.Outlined.CalendarMonth)
        return
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (report.lowestSessions.isNotEmpty()) {
            Text(strings.assistantReportLowestSessionsLabel, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
            report.lowestSessions.forEach { LowestSessionRow(it, strings) }
            Spacer(Modifier.size(4.dp))
        }
        Text(strings.assistantReportSessionTurnoutLabel, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
        report.sessionAttendance.forEach { SessionAttendanceRow(it, strings) }
    }
}

@Composable
private fun SessionAttendanceRow(entry: SessionAttendanceEntry, strings: Strings) {
    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(
                strings.assistantSessionNumberFormat(entry.sessionNumber),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
            )
            if (entry.sessionType.isNotBlank()) {
                Text(strings.sessionTypeLabel(entry.sessionType), style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
            }
        }
        Text(
            strings.assistantReportTurnoutFormat(entry.count, entry.pct),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

@Composable
private fun LowestSessionRow(session: LowestSession, strings: Strings) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .background(AppColors.coral.copy(alpha = 0.08f))
            .padding(horizontal = 10.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            strings.assistantSessionNumberFormat(session.sessionNumber),
            modifier = Modifier.weight(1f),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textPrimary,
        )
        Text(
            strings.assistantReportTurnoutFormat(session.count, session.pct),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.coral,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

@Composable
private fun AtRiskTabContent(students: List<StudentAtRisk>, strings: Strings) {
    if (students.isEmpty()) {
        EmptyState(strings.assistantReportNoAtRiskTitle, strings.assistantReportNoAtRiskSubtitle, icon = Icons.Outlined.PersonOff)
        return
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        students.forEach { StudentAtRiskRow(it, strings) }
    }
}

@Composable
private fun StudentAtRiskRow(student: StudentAtRisk, strings: Strings) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(8.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 10.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(
                "${student.firstName} ${student.lastName}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
            )
            Text(
                listOfNotNull(
                    "#${student.indexNumber}",
                    student.smer.ifBlank { null },
                ).joinToString(" · "),
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textMuted,
                maxLines = 1,
            )
        }
        Column(horizontalAlignment = Alignment.End) {
            Text("${student.attendancePct}%", style = MaterialTheme.typography.titleSmall, color = AppColors.coral, fontWeight = FontWeight.Bold)
            Text(
                strings.assistantReportRemainingAllowedFormat(student.remainingAllowed),
                style = MaterialTheme.typography.labelSmall,
                color = AppColors.textMuted,
            )
        }
    }
}
