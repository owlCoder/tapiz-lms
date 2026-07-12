package rs.tapizlabs.lms.ui.attendance

import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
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
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CenterFocusStrong
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.InsertChartOutlined
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.WifiTethering
import androidx.compose.material.icons.outlined.QrCode2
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
import rs.tapizlabs.lms.ui.home.OverviewCard
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.StackedAttendanceBar
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusStylePageHeader
import rs.tapizlabs.lms.ui.i18n.LocalStrings

@Composable
fun AttendanceScreen(
    onScan: () -> Unit,
    onMyQr: () -> Unit,
    vm: AttendanceOverviewViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    var handledInitialResume by rememberSaveable { mutableStateOf(false) }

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

    var tab by rememberSaveable { mutableStateOf(AttendanceTab.Skener) }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh, modifier = Modifier.systemBarsPadding()) {
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 4.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item("header") {
            StatusStylePageHeader(
                title = strings.navAttendanceTitle,
                subtitle = strings.navAttendanceSubtitle,
                modifier = Modifier.padding(bottom = 8.dp),
            )
        }

        state.error?.let { message -> item { ErrorBanner(message) } }

        item {
            SegmentedTabs(
                tabs = listOf(
                    SegmentTab(strings.attendanceTabScan, Icons.Outlined.QrCodeScanner),
                    SegmentTab(strings.attendanceTabOverview, Icons.Outlined.CheckCircle),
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
                    AttendanceTab.Skener -> ScanHero(onScan = onScan, onMyQr = onMyQr)
                    AttendanceTab.Pregled -> Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        SectionHeader(strings.attendanceSectionDetails, Icons.Outlined.InsertChartOutlined)
                        // Warning sits inside the Detalji section, above the donut.
                        if (atRisk.isNotEmpty()) RiskCallout(count = atRisk.size)
                        // Same donut overview style as the dashboard.
                        OverviewCard(attended = attended, sessions = total, subjects = state.rows.size)
                        SectionHeader(strings.attendanceSectionBySubject, Icons.Outlined.CheckCircle)
                        when {
                            state.loading -> SkeletonList(count = 3)
                            state.rows.isEmpty() -> GlassCard(modifier = Modifier.fillMaxWidth()) {
                                Text(strings.attendanceNoData, color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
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

/**
 * Check-in hero (tab 1): a clean static gradient QR badge, a bold heading, and an
 * **animated** 3-step walkthrough that auto-advances through "Otvori skener →
 * Uperi na kod → Zabeleženo" (each step lights up in turn), then the scan CTA.
 */
@Composable
private fun ScanHero(onScan: () -> Unit, onMyQr: () -> Unit) {
    val c = AppColors
    val strings = LocalStrings.current
    val scanSteps = remember(strings) {
        listOf(
            ScanStep(Icons.Outlined.QrCodeScanner, strings.attendanceScanStepOpen),
            ScanStep(Icons.Outlined.CenterFocusStrong, strings.attendanceScanStepAim),
            ScanStep(Icons.Outlined.CheckCircle, strings.attendanceScanStepRecorded),
        )
    }
    // Auto-advance the highlighted step on a loop, so the row reads as a little
    // walkthrough of how check-in works without the user touching anything.
    var activeStep by remember { mutableStateOf(0) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(2800)
            activeStep = (activeStep + 1) % scanSteps.size
        }
    }

    Column {
    // QR check-in hero on top.
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Clean gradient QR tile (no halo ring behind it).
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Brush.linearGradient(listOf(c.primaryBright, c.primary))),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Outlined.QrCodeScanner, contentDescription = null, tint = Color.White, modifier = Modifier.size(44.dp))
            }

            Spacer(Modifier.height(22.dp))
            Text(strings.attendanceCheckInTitle, style = MaterialTheme.typography.headlineSmall, color = c.textPrimary, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Text(
                strings.attendanceCheckInSubtitle,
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
                scanSteps.forEachIndexed { i, step ->
                    ScanStepCell(step = step, active = i == activeStep, modifier = Modifier.weight(1f))
                    if (i < scanSteps.lastIndex) {
                        StepConnector(active = activeStep > i)
                    }
                }
            }

            Spacer(Modifier.height(20.dp))
            GlassButton(text = strings.attendanceOpenScannerAction, onClick = onScan, icon = Icons.Outlined.QrCodeScanner, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(10.dp))
            // Reverse flow: the assistant scans the student's personal code instead.
            GlassGhostButton(text = strings.myQrAction, onClick = onMyQr, icon = Icons.Outlined.QrCode2, modifier = Modifier.fillMaxWidth())
        }
    }

    Spacer(Modifier.height(14.dp))

    // Helpful notes below the hero.
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            ScanTip(
                icon = Icons.Outlined.Schedule,
                title = strings.attendanceTipShortLivedTitle,
                body = strings.attendanceTipShortLivedBody,
            )
            ScanTip(
                icon = Icons.Outlined.WifiTethering,
                title = strings.attendanceTipOneCheckInTitle,
                body = strings.attendanceTipOneCheckInBody,
            )
            ScanTip(
                icon = Icons.Outlined.LightMode,
                title = strings.attendanceTipLowLightTitle,
                body = strings.attendanceTipLowLightBody,
            )
        }
    }
    }
}

@Composable
private fun ScanTip(icon: ImageVector, title: String, body: String) {
    Row(verticalAlignment = Alignment.Top) {
        Box(
            modifier = Modifier.size(34.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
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
    // Very soft, slow cross-fade of the active highlight on the chip + label.
    val chipColor by animateColorAsState(
        targetValue = if (active) c.primary else c.cardSubtle,
        animationSpec = Motion.enterTween(Motion.Emphasis),
        label = "stepChip",
    )
    val iconTint by animateColorAsState(
        targetValue = if (active) Color.White else c.textMuted,
        animationSpec = Motion.enterTween(Motion.Emphasis),
        label = "stepIcon",
    )
    val labelColor by animateColorAsState(
        targetValue = if (active) c.textPrimary else c.textMuted,
        animationSpec = Motion.enterTween(Motion.Emphasis),
        label = "stepLabel",
    )
    // Smoothly grow/shrink the chip with the same slow tween as the colours, so the
    // whole change between steps is one continuous, lagano crossfade (no pop/bounce).
    val chipScale by animateFloatAsState(
        targetValue = if (active) 1f else 0.92f,
        animationSpec = Motion.enterTween(Motion.Emphasis),
        label = "stepScale",
    )

    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(7.dp),
    ) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .graphicsLayer { scaleX = chipScale; scaleY = chipScale }
                .clip(RoundedCornerShape(12.dp))
                .background(chipColor),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                step.icon,
                contentDescription = null,
                tint = iconTint,
                modifier = Modifier.size(21.dp),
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
        animationSpec = Motion.enterTween(Motion.Emphasis),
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

@Composable
private fun RiskCallout(count: Int) {
    val strings = LocalStrings.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(androidx.compose.foundation.shape.RoundedCornerShape(12.dp))
            .background(AppColors.coral.copy(alpha = 0.12f))
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(34.dp).clip(androidx.compose.foundation.shape.RoundedCornerShape(12.dp)).background(AppColors.coral.copy(alpha = 0.16f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Outlined.WarningAmber, contentDescription = null, tint = AppColors.coral, modifier = Modifier.size(19.dp))
        }
        Spacer(Modifier.size(12.dp))
        Column {
            Text(
                strings.attendanceRiskCountFormat(count),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.coral,
                fontWeight = FontWeight.SemiBold,
            )
            Spacer(Modifier.size(2.dp))
            Text(
                strings.attendanceRiskWarningBody,
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textPrimary,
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
                        val strings = LocalStrings.current
                        Text(strings.attendancePresentCountFormat(row.attended), style = MaterialTheme.typography.bodyMedium, color = AppColors.mint, fontWeight = FontWeight.Medium)
                        Text(" · ", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        Text(strings.attendanceMissedCountFormat(row.missed), style = MaterialTheme.typography.bodyMedium, color = AppColors.coral, fontWeight = FontWeight.Medium)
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
        Text(LocalStrings.current.attendanceRiskChipLabel, style = MaterialTheme.typography.labelSmall, color = AppColors.coral, fontWeight = FontWeight.SemiBold)
    }
}
