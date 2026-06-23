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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.data.model.AttendanceStats
import rs.tapizlms.app.data.model.SessionAttendanceCount
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.ChartLegendRow
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StackedAttendanceBar
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantAnalyticsScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    vm: AssistantAnalyticsViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()

    LaunchedEffect(subjectId) { vm.bind(subjectId) }

    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 132.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            when {
                state.loading -> item { SkeletonList(count = 3) }
                state.locked -> item {
                    EmptyState("Analitika nije u tvom planu", "Nadogradnja se obavlja na tapiz.site.", icon = Icons.Outlined.Lock)
                }
                state.stats == null || state.stats!!.totalSessions == 0 -> item {
                    EmptyState("Nema podataka", "Analitika će se pojaviti kada bude prisustva.", icon = Icons.Outlined.BarChart)
                }
                else -> {
                    val stats = state.stats!!
                    // Present = all recorded attendances; the theoretical maximum is
                    // sessions × students, so absent = max − present.
                    val maxPossible = (stats.totalSessions * stats.totalStudents).coerceAtLeast(0)
                    val present = stats.totalAttendances.coerceIn(0, maxPossible.takeIf { it > 0 } ?: stats.totalAttendances)
                    val absent = (maxPossible - present).coerceAtLeast(0)

                    // Donut hero — present vs absent across all sessions.
                    item {
                        GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                AttendanceDonut(attended = present, missed = absent, caption = "popunjenost")
                                Column(
                                    Modifier.padding(start = 18.dp).weight(1f),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    ChartLegendRow(AppColors.mint, "Prisutni", present.toString())
                                    ChartLegendRow(AppColors.coral, "Odsutni", absent.toString())
                                    ChartLegendRow(AppColors.primary, "Maksimum", maxPossible.toString())
                                }
                            }
                        }
                    }

                    // Compact summary stats.
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            StatBox(Icons.Outlined.Groups, "Studenti", stats.totalStudents, Modifier.weight(1f))
                            StatBox(Icons.AutoMirrored.Outlined.EventNote, "Sesije", stats.totalSessions, Modifier.weight(1f))
                            StatBox(Icons.Outlined.BarChart, "Prisustva", stats.totalAttendances, Modifier.weight(1f))
                        }
                    }

                    if (stats.perSession.isNotEmpty()) {
                        item { SectionHeader("Po sesiji", Icons.AutoMirrored.Outlined.EventNote, modifier = Modifier.fillMaxWidth()) }
                        items(stats.perSession, key = { it.sessionId }) { row ->
                            SessionAttendanceCard(row, stats.totalStudents)
                        }
                    }
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter), hazeState = headerHazeState)
        AppTopBar(onBack = onBack, title = subjectName, subtitle = "Analitika prisustva", insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
    }
}

@Composable
private fun StatBox(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, value: Int, modifier: Modifier = Modifier) {
    GlassCard(modifier) {
        Column {
            Box(
                modifier = Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { androidx.compose.material3.Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp)) }
            Spacer(Modifier.size(8.dp))
            Text(value.toString(), style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
        }
    }
}

/**
 * One session as a card: a numbered badge, the session type, present/absent counts
 * and a stacked present/absent bar — so the assistant reads each session's turnout
 * at a glance instead of a bare type + number.
 */
@Composable
private fun SessionAttendanceCard(row: SessionAttendanceCount, totalStudents: Int) {
    val present = row.count.toIntOrNull() ?: 0
    val absent = (totalStudents - present).coerceAtLeast(0)
    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        "#${row.sessionNumber.ifBlank { "?" }}",
                        style = MaterialTheme.typography.labelLarge,
                        color = AppColors.primary,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Text(
                        row.sessionType.ifBlank { "Sesija ${row.sessionNumber}" },
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textPrimary,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                    )
                    Row {
                        Text("Prisutni $present", style = MaterialTheme.typography.bodyMedium, color = AppColors.mint, fontWeight = FontWeight.Medium)
                        Text(" · ", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        Text("odsutni $absent", style = MaterialTheme.typography.bodyMedium, color = AppColors.coral, fontWeight = FontWeight.Medium)
                    }
                }
                Text(
                    "$present/$totalStudents",
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textSecondary,
                    fontWeight = FontWeight.Bold,
                )
            }
            StackedAttendanceBar(attended = present, missed = absent)
        }
    }
}
