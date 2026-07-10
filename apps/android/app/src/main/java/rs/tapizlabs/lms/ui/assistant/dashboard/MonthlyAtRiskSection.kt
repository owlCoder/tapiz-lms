package rs.tapizlabs.lms.ui.assistant.dashboard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.SubjectReport
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.PagedTable
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Matches web's `DASHBOARD_PAGE_SIZE` for the monthly/at-risk dashboard tables. */
private const val DASHBOARD_PAGE_SIZE = 3

/**
 * "03 Mesečni pregled": paginated monthly per-subject attendance report, as
 * label/value stat cards (mobile-friendly — a fixed-column table clips at
 * phone width). The at-risk-students table was dropped: it's redundant with
 * the KPI grid's "Studenti u riziku" count above and added too much scroll
 * for a single dashboard screen.
 */
@Composable
fun MonthlyAtRiskSection(
    monthlyReports: List<SubjectReport>,
    monthlyPage: Int,
    onMonthlyPageChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current

    // No repeated "Mesečni pregled" title here — the SectionHeader above this
    // composable already says it; a second title inside the card just duplicated it.
    GlassCard(modifier = modifier.fillMaxWidth()) {
        PagedTable(
            items = monthlyReports,
            page = monthlyPage,
            pageSize = DASHBOARD_PAGE_SIZE,
            onPageChange = onMonthlyPageChange,
            emptyMessage = strings.dashboardMonthlyNoData,
            header = {},
            // Same name/%/fill-bar row style as AttendanceSubjectsSection's
            // SubjectAttendanceRow, for visual consistency between the two
            // per-subject lists on this dashboard (instead of the flatter,
            // low-contrast label/value pair cards this used before).
            row = { report -> MonthlySubjectRow(report) },
        )
    }
}

@Composable
private fun MonthlySubjectRow(report: SubjectReport) {
    val strings = LocalStrings.current
    Column(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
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
        rs.tapizlabs.lms.ui.components.LinearFillBar(ratio = report.avgAttendancePct / 100f)
    }
}
