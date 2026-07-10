package rs.tapizlabs.lms.ui.assistant.dashboard

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.SessionAttendanceEntry
import rs.tapizlabs.lms.data.model.SubjectReport
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.PagedTable
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BarChart

/** Matches web's `DASHBOARD_PAGE_SIZE` for the dashboard's paginated tables (see [MonthlyAtRiskSection]'s own copy). */
private const val DASHBOARD_PAGE_SIZE = 3

/** Last N sessions plotted in [SessionTypeBarChart] — narrower than web's "last 10" since phone width is much tighter. */
private const val CHART_SESSION_COUNT = 6

/**
 * "02 Prisustvo i predmeti": a session-type-tabbed bar chart of recent session
 * turnout, plus a paginated "subjects by attendance" table. Sibling section to
 * [MonthlyAtRiskSection] on the assistant dashboard.
 */
@Composable
fun AttendanceSubjectsSection(
    weeklyReports: List<SubjectReport>,
    sessionTypeTab: Int,
    subjectsPage: Int,
    onTabChange: (Int) -> Unit,
    onPageChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    val allEntries = remember(weeklyReports) { weeklyReports.flatMap { it.sessionAttendance } }

    // Derive the top-3 most common session types actually present in the data
    // (by occurrence count) instead of hardcoding the fixed Serbian session-type
    // set — some datasets may only use 1-2 of the 5 known types.
    val topSessionTypes = remember(allEntries) {
        allEntries.groupingBy { it.sessionType }
            .eachCount()
            .entries
            .sortedByDescending { it.value }
            .take(3)
            .map { it.key }
    }

    val tabs = remember(topSessionTypes, strings) {
        listOf(SegmentTab(label = strings.assistantSessionTypeAll, icon = Icons.Outlined.BarChart)) +
            topSessionTypes.map { type -> SegmentTab(label = strings.sessionTypeLabel(type), icon = Icons.Outlined.BarChart) }
    }
    // Guard against a stale selected index if the underlying data shrank the tab count.
    val safeTab = sessionTypeTab.coerceIn(0, (tabs.size - 1).coerceAtLeast(0))

    val filteredEntries = remember(allEntries, safeTab, topSessionTypes) {
        if (safeTab == 0) {
            allEntries
        } else {
            val type = topSessionTypes.getOrNull(safeTab - 1)
            if (type == null) emptyList() else allEntries.filter { it.sessionType == type }
        }
    }

    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        SegmentedTabs(tabs = tabs, selectedIndex = safeTab, onSelect = onTabChange)

        GlassCard(modifier = Modifier.fillMaxWidth(), contentPadding = PaddingValues(16.dp)) {
            if (filteredEntries.isEmpty()) {
                EmptyState(title = strings.attendanceNoData)
            } else {
                SessionTypeBarChart(entries = filteredEntries, modifier = Modifier.fillMaxWidth().height(140.dp))
            }
        }

        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Text(
                    strings.dashboardSubjectsByAttendanceTitle,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.Bold,
                )
                Spacer(Modifier.height(12.dp))
                // Card-per-subject layout, styled like the "Najaktivniji predmeti" rows
                // above (name + turnout % + StackedAttendanceBar) for visual consistency,
                // instead of a rigid 4-column table that clips at phone width.
                PagedTable(
                    items = weeklyReports,
                    page = subjectsPage,
                    pageSize = DASHBOARD_PAGE_SIZE,
                    onPageChange = onPageChange,
                    emptyMessage = strings.attendanceNoData,
                    header = {},
                    row = { report -> SubjectAttendanceRow(report) },
                )
            }
        }
    }
}

/** One subject's turnout row: name/code, average %, and a filled progress bar. */
@Composable
private fun SubjectAttendanceRow(report: SubjectReport) {
    val strings = LocalStrings.current
    Column(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    report.subjectName,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                )
                Text(
                    "${report.subjectCode} · ${strings.dashboardMonthlyColSessions}: ${report.totalSessions}",
                    style = MaterialTheme.typography.bodySmall,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            Text(
                "${report.avgAttendancePct}%",
                style = MaterialTheme.typography.titleSmall,
                color = AppColors.primary,
                fontWeight = FontWeight.Bold,
            )
        }
        Spacer(Modifier.height(8.dp))
        AttendanceFillBar(ratio = report.avgAttendancePct / 100f)
    }
}

/** A simple single-colour filled progress bar for a plain turnout percentage (no attended/missed split like [rs.tapizlabs.lms.ui.components.StackedAttendanceBar] needs). */
@Composable
private fun AttendanceFillBar(ratio: Float, modifier: Modifier = Modifier) {
    val c = AppColors
    Box(
        modifier = modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(50)).background(c.cardSubtle),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth(ratio.coerceIn(0f, 1f))
                .height(8.dp)
                .clip(RoundedCornerShape(50))
                .background(c.primary),
        )
    }
}

/**
 * Compact bar chart: one vertical bar per session, sorted by session number
 * ascending and sliced to the last [CHART_SESSION_COUNT] entries, height scaled
 * to each session's turnout `pct` (0-100). Each bar carries its own `%` label
 * above it and session number below, plus faint horizontal guide lines at
 * 25/50/75/100% so bar heights read at a glance instead of floating unanchored.
 */
@Composable
private fun SessionTypeBarChart(entries: List<SessionAttendanceEntry>, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    val bars = remember(entries) {
        entries.sortedBy { it.sessionNumber }.takeLast(CHART_SESSION_COUNT)
    }

    val guideColor = AppColors.stroke
    val barColor = AppColors.primary
    Column(modifier = modifier) {
        Text(
            strings.dashboardRecentSessionsChartTitle,
            style = MaterialTheme.typography.labelLarge,
            color = AppColors.textMuted,
            fontWeight = FontWeight.SemiBold,
        )
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth().weight(1f),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            bars.forEachIndexed { index, entry ->
                Column(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        "${entry.pct}%",
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textPrimary,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Spacer(Modifier.height(4.dp))
                    Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.BottomCenter) {
                        // Faint 25/50/75% guide lines behind the bar, anchored to this
                        // column's own height so they line up with the bar's fill ratio.
                        Canvas(modifier = Modifier.matchParentSize()) {
                            listOf(0.25f, 0.5f, 0.75f).forEach { guide ->
                                drawLine(
                                    color = guideColor,
                                    start = Offset(0f, size.height * (1 - guide)),
                                    end = Offset(size.width, size.height * (1 - guide)),
                                    strokeWidth = 1.dp.toPx(),
                                )
                            }
                        }
                        // A visible sliver even at 0% (instead of an invisible bar) — so a
                        // chart full of low-turnout sessions still reads as N distinct bars
                        // rather than looking broken/empty.
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .fillMaxHeight((entry.pct.coerceIn(0, 100) / 100f).coerceAtLeast(0.05f))
                                .clip(RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp))
                                .background(barColor),
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    // Position in this chart's own sequence (1-based), not the raw
                    // `sessionNumber` field — test/incomplete data can leave that at 0
                    // for every entry, which made every label read as a bare "Sesija".
                    // Bare index (no "Sesija N" prefix) — 6 narrow columns don't have
                    // room for the full localized phrase without clipping the number.
                    Text(
                        "${index + 1}",
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textMuted,
                        maxLines = 1,
                        softWrap = false,
                    )
                }
            }
        }
    }
}
