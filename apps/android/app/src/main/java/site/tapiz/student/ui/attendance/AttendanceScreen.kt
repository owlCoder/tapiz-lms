package site.tapiz.student.ui.attendance

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.PageHeader
import site.tapiz.student.ui.components.Refreshable
import site.tapiz.student.ui.components.SkeletonList

@Composable
fun AttendanceScreen(
    onScan: () -> Unit,
    vm: AttendanceOverviewViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    // Refresh on resume so a check-in done via the scanner is reflected here.
    LifecycleResumeEffect(Unit) {
        vm.load()
        onPauseOrDispose { }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 56.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { PageHeader("Prisustvo", "Check-in i pregled dolazaka") }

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
    }
}

@Composable
private fun AttendanceRow(row: SubjectAttendance) {
    val pct = (row.ratio * 100).toInt()
    val barColor = when {
        row.total == 0 -> AppColors.textMuted
        row.ratio >= 0.75f -> AppColors.mint
        row.ratio >= 0.5f -> AppColors.primary
        else -> AppColors.coral
    }
    val animated by animateFloatAsState(row.ratio, label = "attBar")

    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(row.subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                    Text(
                        "Prisutan ${row.attended} / ${row.total} · izostao ${row.missed}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                    )
                }
                Text("$pct%", style = MaterialTheme.typography.titleLarge, color = barColor, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(12.dp))
            // Progress track
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(50))
                    .background(AppColors.accentSoft),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(animated.coerceIn(0f, 1f))
                        .height(8.dp)
                        .clip(RoundedCornerShape(50))
                        .background(barColor),
                )
            }
        }
    }
}
