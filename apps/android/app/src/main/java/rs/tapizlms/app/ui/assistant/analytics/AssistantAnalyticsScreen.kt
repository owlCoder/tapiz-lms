package rs.tapizlms.app.ui.assistant.analytics

import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.AttendanceStats
import rs.tapizlms.app.data.model.SessionAttendanceCount
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantAnalyticsScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    vm: AssistantAnalyticsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(subjectId) { vm.bind(subjectId) }

    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 104.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            when {
                state.loading -> item { SkeletonList(count = 3) }
                state.locked -> item {
                    EmptyState("Analitika nije u tvom planu", "Nadogradnja se obavlja na tapiz.site.", icon = Icons.Outlined.Lock)
                }
                state.stats == null -> item {
                    EmptyState("Nema podataka", "Analitika će se pojaviti kada bude prisustva.", icon = Icons.Outlined.BarChart)
                }
                else -> {
                    val stats = state.stats!!
                    item { SummaryRow(stats) }
                    if (stats.perSession.isNotEmpty()) {
                        item {
                            Text("Po sesiji", style = MaterialTheme.typography.titleMedium, color = AppColors.textSecondary, fontWeight = FontWeight.SemiBold)
                        }
                        items(stats.perSession, key = { it.sessionId }) { row -> SessionBar(row, stats.totalStudents) }
                    }
                }
            }
        }

        AppTopBar(onBack = onBack, title = subjectName, subtitle = "Analitika prisustva", insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
    }
}

@Composable
private fun SummaryRow(stats: AttendanceStats) {
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        StatBox("Studenti", stats.totalStudents, Modifier.weight(1f))
        StatBox("Sesije", stats.totalSessions, Modifier.weight(1f))
        StatBox("Prisustva", stats.totalAttendances, Modifier.weight(1f))
    }
}

@Composable
private fun StatBox(label: String, value: Int, modifier: Modifier = Modifier) {
    GlassCard(modifier) {
        Column {
            Text(value.toString(), style = MaterialTheme.typography.headlineSmall, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
        }
    }
}

@Composable
private fun SessionBar(row: SessionAttendanceCount, totalStudents: Int) {
    val count = row.count.toIntOrNull() ?: 0
    val fraction = if (totalStudents > 0) (count.toFloat() / totalStudents).coerceIn(0f, 1f) else 0f
    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row {
                Text(
                    row.sessionType.ifBlank { "Sesija ${row.sessionNumber}" },
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                    modifier = Modifier.weight(1f),
                )
                Text("$count/$totalStudents", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
            }
            Box(
                modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(50)).background(AppColors.cardSubtle),
            ) {
                Box(Modifier.fillMaxWidth(fraction).height(8.dp).clip(RoundedCornerShape(50)).background(AppColors.primary))
            }
        }
    }
}
