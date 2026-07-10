package rs.tapizlabs.lms.ui.assistant.dashboard

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.components.AttendanceTrendChart
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * 2x2 KPI grid for the assistant dashboard: registered students, active
 * subjects, average attendance and students at risk, each with a compact
 * sparkline. Mirrors the "2-per-row" grid pattern already used for Quick
 * Actions in [AssistantDashboardScreen] (`CompactQuickAction` rows), but with
 * [GlassCard] KPI tiles instead.
 */
@Composable
fun DashboardKpiGrid(kpis: DashboardKpis, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    val normalizedRiskSpark = run {
        val maxRisk = (kpis.riskSpark.maxOrNull() ?: 1f).coerceAtLeast(1f)
        kpis.riskSpark.map { it / maxRisk }
    }

    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            KpiCard(
                label = strings.assistantKpiRegisteredStudents,
                value = kpis.totalStudents?.toString() ?: "—",
                spark = kpis.studentsSpark,
                accent = AppColors.primary,
                modifier = Modifier.weight(1f),
            )
            KpiCard(
                label = strings.assistantKpiActiveSubjects,
                value = kpis.activeSubjCount.toString(),
                spark = kpis.subjectsSpark,
                accent = AppColors.primary,
                modifier = Modifier.weight(1f),
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            KpiCard(
                label = strings.assistantKpiAvgAttendance,
                value = kpis.weeklyAvg?.let { "$it%" } ?: "—",
                spark = kpis.attendanceSpark,
                accent = AppColors.mint,
                modifier = Modifier.weight(1f),
            )
            KpiCard(
                label = strings.assistantKpiStudentsAtRisk,
                value = kpis.uniqueAtRiskCount.toString(),
                spark = normalizedRiskSpark,
                accent = AppColors.coral,
                modifier = Modifier.weight(1f),
            )
        }
    }
}

/** One KPI tile: label, big value, and a compact sparkline underneath. */
@Composable
private fun KpiCard(
    label: String,
    value: String,
    spark: List<Float>,
    accent: Color,
    modifier: Modifier = Modifier,
) {
    GlassCard(modifier = modifier.fillMaxWidth()) {
        Column {
            Text(label, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted, maxLines = 1)
            Text(
                value,
                style = MaterialTheme.typography.headlineSmall,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(8.dp))
            AttendanceTrendChart(spark, height = 40.dp, compact = true)
        }
    }
}
