package rs.tapizlms.app.ui.attendance

import rs.tapizlms.app.ui.theme.AppColors
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.ChartLegendRow
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.StackedAttendanceBar
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.ui.components.StickyPageHeader
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SkeletonList

@Composable
fun AttendanceScreen(
    onScan: () -> Unit,
    onShowHelp: (HelpInfo) -> Unit,
    vm: AttendanceOverviewViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var handledInitialResume by rememberSaveable { mutableStateOf(false) }

    // Refresh on resume so a check-in done via the scanner is reflected here.
    LifecycleResumeEffect(Unit) {
        if (handledInitialResume) vm.load() else handledInitialResume = true
        onPauseOrDispose { }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    Box(Modifier.fillMaxSize()) {
    // Own (screen-local) haze source so the sticky header can frost-blur the
    // list: on these tab routes the scaffold already tags the NavHost as a
    // source for the chrome state, and a header inside that subtree can't sample
    // itself — a dedicated local state keeps the header a sibling of its source.
    val hazeState = remember { HazeState() }
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(hazeState),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 148.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        state.error?.let { message -> item { ErrorBanner(message) } }

        // Hero check-in card
        item {
            GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                    Box(
                        modifier = Modifier
                            .size(76.dp)
                            .clip(CircleShape)
                            .background(Brush.linearGradient(listOf(AppColors.primaryBright, AppColors.primary))),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Outlined.QrCodeScanner, contentDescription = null, tint = Color.White, modifier = Modifier.size(36.dp))
                    }
                    Spacer(Modifier.height(14.dp))
                    Text("Check-in QR kodom", style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Skeniraj kod koji asistent prikaže na času da bi se zabeležilo tvoje prisustvo.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textSecondary,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(Modifier.height(18.dp))
                    GlassButton(text = "Otvori skener", onClick = onScan, icon = Icons.Outlined.QrCodeScanner)
                }
            }
        }

        // Aggregate donut hero — present vs absent across all enrolled subjects.
        if (!state.loading && state.rows.any { it.total > 0 }) {
            item {
                val attended = state.rows.sumOf { it.attended }
                val missed = state.rows.sumOf { it.missed }
                val total = state.rows.sumOf { it.total }
                GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        AttendanceDonut(attended = attended, missed = missed)
                        Column(
                            Modifier.padding(start = 18.dp).weight(1f),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            ChartLegendRow(AppColors.mint, "Prisutan", attended.toString())
                            ChartLegendRow(AppColors.coral, "Izostao", missed.toString())
                            ChartLegendRow(AppColors.primary, "Ukupno", total.toString())
                        }
                    }
                }
            }
        }

        // Per-subject overview
        item { SectionHeader("Pregled po predmetu", Icons.Outlined.CheckCircle) }

        when {
            state.loading -> item { SkeletonList(count = 3) }
            state.rows.isEmpty() -> item {
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Text("Nema podataka o prisustvu.", color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
                }
            }
            else -> items(state.rows, key = { it.subject.id }) { row -> AttendanceRow(row) }
        }
    }
    StickyPageHeader(
            hazeState = hazeState,
        title = "Prisustvo",
        subtitle = "Check-in i pregled dolazaka",
        modifier = Modifier.align(Alignment.TopCenter),
        trailing = {
            HelpButton(onClick = {
                onShowHelp(
                    HelpInfo(
                        "Prisustvo",
                        "Skeniraj QR kod na času da evidentiraš dolazak. Ispod vidiš pregled " +
                            "prisustva po predmetima i procenat dolazaka.",
                    ),
                )
            })
        },
    )
    }
    }
}

@Composable
private fun AttendanceRow(row: SubjectAttendance) {
    val pct = (row.ratio * 100).toInt()
    // The percentage colour reads the standing at a glance; coral once at-risk.
    val pctColor = when {
        row.total == 0 -> AppColors.textMuted
        row.ratio >= 0.7f -> AppColors.mint
        row.ratio >= 0.5f -> AppColors.primary
        else -> AppColors.coral
    }

    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(row.subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                    if (row.subject.academicYear.isNotBlank()) {
                        Text(
                            row.subject.academicYear,
                            style = MaterialTheme.typography.labelSmall,
                            color = AppColors.textMuted,
                            maxLines = 1,
                        )
                    }
                    // Two-tone counts so present/absent read distinctly (better
                    // contrast than a single muted line).
                    Row {
                        Text("Prisutan ${row.attended}", style = MaterialTheme.typography.bodyMedium, color = AppColors.mint, fontWeight = FontWeight.Medium)
                        Text(" · ", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        Text("izostao ${row.missed}", style = MaterialTheme.typography.bodyMedium, color = AppColors.coral, fontWeight = FontWeight.Medium)
                    }
                }
                Text("$pct%", style = MaterialTheme.typography.titleLarge, color = pctColor, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(12.dp))
            StackedAttendanceBar(attended = row.attended, missed = row.missed)
        }
    }
}
