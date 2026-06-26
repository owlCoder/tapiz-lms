package rs.tapizlms.app.ui.attendance

import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.AttendanceTrendChart
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SegmentTab
import rs.tapizlms.app.ui.components.SegmentedTabs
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
    val trend = rowsWithData.map { it.ratio }

    var tab by rememberSaveable { mutableStateOf(AttendanceTab.Skener) }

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

        item {
            SegmentedTabs(
                tabs = listOf(
                    SegmentTab("Skeniraj", Icons.Outlined.QrCodeScanner),
                    SegmentTab("Pregled", Icons.Outlined.CheckCircle),
                ),
                selectedIndex = tab.ordinal,
                onSelect = { tab = AttendanceTab.entries[it] },
            )
        }

        // Whole tab body cross-fades + slides when switching (one animated unit).
        item {
            AnimatedContent(
                targetState = tab,
                transitionSpec = {
                    val forward = targetState.ordinal > initialState.ordinal
                    val dir = if (forward) 1 else -1
                    (slideInHorizontally(Motion.enterTween(Motion.Normal)) { full -> dir * full / 4 } +
                        fadeIn(Motion.enterTween(Motion.Normal)))
                        .togetherWith(
                            slideOutHorizontally(Motion.exitTween(Motion.Fast)) { full -> -dir * full / 4 } +
                                fadeOut(Motion.exitTween(Motion.Fast)),
                        )
                },
                label = "attendanceTab",
            ) { current ->
                when (current) {
                    AttendanceTab.Skener -> ScanHero(onScan = onScan)
                    AttendanceTab.Pregled -> Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        OverviewSummaryCard(
                            attended = attended,
                            missed = missed,
                            total = total,
                            trend = trend,
                        )
                        if (atRisk.isNotEmpty()) RiskCallout(count = atRisk.size)
                        SectionHeader("Pregled po predmetu", Icons.Outlined.CheckCircle)
                        when {
                            state.loading -> SkeletonList(count = 3)
                            state.rows.isEmpty() -> GlassCard(modifier = Modifier.fillMaxWidth()) {
                                Text("Nema podataka o prisustvu.", color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
                            }
                            else -> Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                                state.rows.forEach { row -> AttendanceRow(row) }
                            }
                        }
                    }
                }
            }
        }
    }
    }
    }
}

/** The two halves of the attendance screen. */
private enum class AttendanceTab { Skener, Pregled }

/** Attendance ratio below this reads as "at risk" (coral) across the screen. */
private const val RISK_THRESHOLD = 0.5f

/**
 * Premium check-in hero (tab 1): a large gradient QR badge with a softly pulsing
 * halo ring, a bold heading, a 3-step "how it works" strip, and the prominent scan
 * CTA. This is the focal action of the screen, so it's given room to breathe.
 */
@Composable
private fun ScanHero(onScan: () -> Unit) {
    val c = AppColors
    // Slow breathing pulse for the halo behind the QR badge.
    val pulse = rememberInfiniteTransition(label = "scanPulse")
    val scale by pulse.animateFloat(
        initialValue = 0.92f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(tween(2200, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "scanPulseScale",
    )
    val glowAlpha by pulse.animateFloat(
        initialValue = 0.35f,
        targetValue = 0.12f,
        animationSpec = infiniteRepeatable(tween(2200, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "scanPulseAlpha",
    )

    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // QR badge with a pulsing halo.
            Box(contentAlignment = Alignment.Center) {
                Box(
                    modifier = Modifier
                        .size(150.dp)
                        .graphicsLayer { scaleX = scale; scaleY = scale }
                        .clip(CircleShape)
                        .background(c.primary.copy(alpha = glowAlpha)),
                )
                Box(
                    modifier = Modifier
                        .size(108.dp)
                        .clip(CircleShape)
                        .background(c.primary.copy(alpha = if (c.isDark) 0.16f else 0.12f)),
                )
                Box(
                    modifier = Modifier
                        .size(84.dp)
                        .clip(RoundedCornerShape(26.dp))
                        .background(Brush.linearGradient(listOf(c.primaryBright, c.primary))),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Outlined.QrCodeScanner, contentDescription = null, tint = Color.White, modifier = Modifier.size(42.dp))
                }
            }

            Spacer(Modifier.height(22.dp))
            Text("Check-in QR kodom", style = MaterialTheme.typography.headlineSmall, color = c.textPrimary, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Text(
                "Skeniraj kod koji asistent prikaže na času\ni tvoje prisustvo se beleži istog trenutka.",
                style = MaterialTheme.typography.bodyMedium,
                color = c.textSecondary,
                textAlign = TextAlign.Center,
            )

            Spacer(Modifier.height(20.dp))
            // Three-step "how it works" strip.
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                HowToStep("1", "Otvori skener", Modifier.weight(1f))
                HowToStep("2", "Uperi na kod", Modifier.weight(1f))
                HowToStep("3", "Gotovo ✓", Modifier.weight(1f))
            }

            Spacer(Modifier.height(20.dp))
            GlassButton(text = "Otvori skener", onClick = onScan, icon = Icons.Outlined.QrCodeScanner, modifier = Modifier.fillMaxWidth())
        }
    }
}

@Composable
private fun HowToStep(num: String, label: String, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(AppColors.cardSubtle)
            .padding(vertical = 12.dp, horizontal = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Box(
            modifier = Modifier.size(26.dp).clip(CircleShape).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Text(num, style = MaterialTheme.typography.labelMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
        }
        Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.textSecondary, textAlign = TextAlign.Center, maxLines = 2)
    }
}

/** Tab-2 header: overall ring + counts on top, trend chart below. */
@Composable
private fun OverviewSummaryCard(attended: Int, missed: Int, total: Int, trend: List<Float>) {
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
            // Fancy trend line across subjects' attendance ratios.
            if (trend.size >= 2) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Trend po predmetima", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted, fontWeight = FontWeight.Medium)
                    AttendanceTrendChart(values = trend)
                }
            }
        }
    }
}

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
