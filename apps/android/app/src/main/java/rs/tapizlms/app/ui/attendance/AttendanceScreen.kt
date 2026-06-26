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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.WarningAmber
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.StackedAttendanceBar
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.stickyPageHeaderContentTopPadding

@Composable
fun AttendanceScreen(
    onScan: () -> Unit,
    vm: AttendanceOverviewViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var handledInitialResume by rememberSaveable { mutableStateOf(false) }
    val headerContentTopPadding = stickyPageHeaderContentTopPadding()

    // Refresh on resume so a check-in done via the scanner is reflected here.
    LifecycleResumeEffect(Unit) {
        if (handledInitialResume) vm.load() else handledInitialResume = true
        onPauseOrDispose { }
    }

    val rowsWithData = state.rows.filter { it.total > 0 }
    val attended = rowsWithData.sumOf { it.attended }
    val missed = rowsWithData.sumOf { it.missed }
    val total = rowsWithData.sumOf { it.total }
    val atRisk = rowsWithData.filter { it.ratio < RISK_THRESHOLD }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = headerContentTopPadding, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        state.error?.let { message -> item { ErrorBanner(message) } }

        // Compact summary band: overall standing ring on the left, scan CTA on the
        // right — replaces the tall scan hero + separate donut card (less dead space,
        // useful content sooner).
        item {
            GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        AttendanceDonut(attended = attended, missed = missed, size = 84.dp, stroke = 10.dp)
                        Column(
                            Modifier.padding(start = 18.dp).weight(1f),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Text("Ukupno prisustvo", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted, fontWeight = FontWeight.Medium)
                            Row(verticalAlignment = Alignment.Bottom) {
                                Text("$attended", style = MaterialTheme.typography.headlineSmall, color = AppColors.mint, fontWeight = FontWeight.Bold)
                                Text(" / $total termina", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, modifier = Modifier.padding(bottom = 2.dp))
                            }
                            Text("$missed izostanaka", style = MaterialTheme.typography.bodyMedium, color = AppColors.coral, fontWeight = FontWeight.Medium)
                        }
                    }
                    GlassButton(text = "Otvori skener", onClick = onScan, icon = Icons.Outlined.QrCodeScanner)
                }
            }
        }

        // At-risk callout — one glance tells the student which subjects are slipping.
        if (atRisk.isNotEmpty()) {
            item {
                RiskCallout(count = atRisk.size)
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
            else -> items(state.rows, key = { it.subject.id }) { row ->
                Box(Modifier.animateItem()) { AttendanceRow(row) }
            }
        }
    }
    }
    }
}

/** Attendance ratio below this reads as "at risk" (coral) across the screen. */
private const val RISK_THRESHOLD = 0.5f

@Composable
private fun RiskCallout(count: Int) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(androidx.compose.foundation.shape.RoundedCornerShape(16.dp))
            .background(AppColors.coral.copy(alpha = 0.12f))
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(34.dp).clip(androidx.compose.foundation.shape.RoundedCornerShape(11.dp)).background(AppColors.coral.copy(alpha = 0.16f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Outlined.WarningAmber, contentDescription = null, tint = AppColors.coral, modifier = Modifier.size(19.dp))
        }
        Spacer(Modifier.size(12.dp))
        Column {
            Text(
                if (count == 1) "1 predmet u riziku" else "$count predmeta u riziku",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.coral,
                fontWeight = FontWeight.SemiBold,
            )
            Text(
                "Prisustvo je ispod 50% — pazi na naredne termine.",
                style = MaterialTheme.typography.labelSmall,
                color = AppColors.textSecondary,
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
            Row(verticalAlignment = Alignment.Top) {
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            row.subject.name,
                            style = MaterialTheme.typography.bodyLarge,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            modifier = Modifier.weight(1f, fill = false),
                        )
                        if (row.total > 0 && row.ratio < RISK_THRESHOLD) {
                            Spacer(Modifier.size(8.dp))
                            RiskChip()
                        }
                    }
                    // Two-tone counts so present/absent read distinctly.
                    Row(modifier = Modifier.padding(top = 2.dp)) {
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

@Composable
private fun RiskChip() {
    Row(
        modifier = Modifier
            .clip(androidx.compose.foundation.shape.RoundedCornerShape(50))
            .background(AppColors.coral.copy(alpha = 0.14f))
            .padding(horizontal = 8.dp, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.WarningAmber, contentDescription = null, tint = AppColors.coral, modifier = Modifier.size(12.dp))
        Spacer(Modifier.size(4.dp))
        Text("rizik", style = MaterialTheme.typography.labelSmall, color = AppColors.coral, fontWeight = FontWeight.SemiBold)
    }
}
