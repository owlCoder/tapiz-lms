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

    GlassCard(modifier = modifier.fillMaxWidth()) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(
                strings.dashboardMonthlyOverviewTitle,
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(12.dp))
            PagedTable(
                items = monthlyReports,
                page = monthlyPage,
                pageSize = DASHBOARD_PAGE_SIZE,
                onPageChange = onMonthlyPageChange,
                emptyMessage = strings.dashboardMonthlyNoData,
                header = {},
                row = { report ->
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(AppColors.cardSubtle)
                            .padding(12.dp),
                    ) {
                        Text(
                            report.subjectName,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                        )
                        Text(
                            report.subjectCode,
                            style = MaterialTheme.typography.bodySmall,
                            color = AppColors.textMuted,
                        )
                        Spacer(Modifier.height(8.dp))
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                            StatPair(strings.dashboardMonthlyColSessions, report.totalSessions.toString())
                            StatPair(strings.dashboardMonthlyColAvg, "${report.avgAttendancePct}%")
                        }
                    }
                },
            )
        }
    }
}

/** One label-over-value stat, used inside the monthly-report mobile cards. */
@Composable
private fun StatPair(label: String, value: String) {
    Column {
        Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
        Text(value, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
    }
}
