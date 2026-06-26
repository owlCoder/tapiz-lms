package rs.tapizlms.app.ui.attendance

import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CenterFocusStrong
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.InsertChartOutlined
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.WifiTethering
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import kotlinx.coroutines.delay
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
                        SectionHeader("Detalji", Icons.Outlined.InsertChartOutlined)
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

/** One step of the check-in walkthrough: an icon + a short label. */
private data class ScanStep(val icon: ImageVector, val label: String)

private val SCAN_STEPS = listOf(
    ScanStep(Icons.Outlined.QrCodeScanner, "Otvori skener"),
    ScanStep(Icons.Outlined.CenterFocusStrong, "Uperi na kod"),
    ScanStep(Icons.Outlined.CheckCircle, "Zabeleženo"),
)

/**
 * Check-in hero (tab 1): a clean static gradient QR badge, a bold heading, and an
 * **animated** 3-step walkthrough that auto-advances through "Otvori skener →
 * Uperi na kod → Zabeleženo" (each step lights up in turn), then the scan CTA.
 */
@Composable
private fun ScanHero(onScan: () -> Unit) {
    val c = AppColors
    // Auto-advance the highlighted step on a loop, so the row reads as a little
    // walkthrough of how check-in works without the user touching anything.
    var activeStep by remember { mutableStateOf(0) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(2200)
            activeStep = (activeStep + 1) % SCAN_STEPS.size
        }
    }

    Column {
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Clean gradient QR tile (no halo ring behind it).
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .clip(RoundedCornerShape(26.dp))
                    .background(Brush.linearGradient(listOf(c.primaryBright, c.primary))),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Outlined.QrCodeScanner, contentDescription = null, tint = Color.White, modifier = Modifier.size(44.dp))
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
            // Animated 3-step walkthrough.
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                SCAN_STEPS.forEachIndexed { i, step ->
                    ScanStepCell(step = step, active = i == activeStep, modifier = Modifier.weight(1f))
                    if (i < SCAN_STEPS.lastIndex) {
                        StepConnector(active = activeStep > i)
                    }
                }
            }

            Spacer(Modifier.height(20.dp))
            GlassButton(text = "Otvori skener", onClick = onScan, icon = Icons.Outlined.QrCodeScanner, modifier = Modifier.fillMaxWidth())
        }
    }

    Spacer(Modifier.height(14.dp))

    // Helpful notes — fills the space below the hero and answers the common
    // "why isn't it working" questions before they're asked.
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            ScanTip(
                icon = Icons.Outlined.Schedule,
                title = "Kod važi kratko",
                body = "Svaki QR ističe za nekoliko sekundi i osvežava se — skeniraj dok je na ekranu.",
            )
            ScanTip(
                icon = Icons.Outlined.WifiTethering,
                title = "Jedan check-in po terminu",
                body = "Dovoljno je da skeniraš jednom; ponovni pokušaji za isti čas se ignorišu.",
            )
            ScanTip(
                icon = Icons.Outlined.LightMode,
                title = "Loše svetlo?",
                body = "Primakni telefon i drži ga mirno — skener uhvati kod čim je u fokusu.",
            )
        }
    }
    }
}

@Composable
private fun ScanTip(icon: ImageVector, title: String, body: String) {
    Row(verticalAlignment = Alignment.Top) {
        Box(
            modifier = Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
        }
        Column(Modifier.padding(start = 12.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(title, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            Text(body, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
        }
    }
}

@Composable
private fun ScanStepCell(step: ScanStep, active: Boolean, modifier: Modifier = Modifier) {
    val c = AppColors
    // Slow, soft cross-fade of the active highlight on the chip + label.
    val chipColor by animateColorAsState(
        targetValue = if (active) c.primary else c.cardSubtle,
        animationSpec = Motion.enterTween(Motion.Slow),
        label = "stepChip",
    )
    val iconTint by animateColorAsState(
        targetValue = if (active) Color.White else c.textMuted,
        animationSpec = Motion.enterTween(Motion.Slow),
        label = "stepIcon",
    )
    val labelColor by animateColorAsState(
        targetValue = if (active) c.textPrimary else c.textMuted,
        animationSpec = Motion.enterTween(Motion.Slow),
        label = "stepLabel",
    )
    val chipScale by animateFloatAsState(
        targetValue = if (active) 1f else 0.9f,
        animationSpec = Motion.spatialSpring(),
        label = "stepScale",
    )

    // Re-draw the icon with a bouncy scale-in every time this step becomes active,
    // so the glyph (especially the final check) "pops" in rather than just tinting.
    val iconPop = remember { Animatable(1f) }
    LaunchedEffect(active) {
        if (active) {
            iconPop.snapTo(0.4f)
            iconPop.animateTo(1f, Motion.pressSpring())
        }
    }

    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(7.dp),
    ) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .graphicsLayer { scaleX = chipScale; scaleY = chipScale }
                .clip(RoundedCornerShape(13.dp))
                .background(chipColor),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                step.icon,
                contentDescription = null,
                tint = iconTint,
                modifier = Modifier
                    .size(21.dp)
                    .graphicsLayer {
                        if (active) {
                            scaleX = iconPop.value
                            scaleY = iconPop.value
                        }
                    },
            )
        }
        Text(
            step.label,
            style = MaterialTheme.typography.labelSmall,
            color = labelColor,
            fontWeight = if (active) FontWeight.SemiBold else FontWeight.Medium,
            textAlign = TextAlign.Center,
            maxLines = 2,
        )
    }
}

/** A short bar between two steps that fills with accent once the step is passed. */
@Composable
private fun StepConnector(active: Boolean) {
    val color by animateColorAsState(
        targetValue = if (active) AppColors.primary else AppColors.stroke,
        animationSpec = Motion.enterTween(Motion.Slow),
        label = "stepConnector",
    )
    Box(
        modifier = Modifier
            .padding(bottom = 22.dp)
            .size(width = 14.dp, height = 2.dp)
            .clip(RoundedCornerShape(50))
            .background(color),
    )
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
