package rs.tapizlabs.lms.ui.assistant.attendance

import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlabs.lms.data.model.ManagedSession
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.CircleIconButton
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.InlineSearchField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.History
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun AssistantSubjectAttendanceScreen(
    subjectId: Int,
    subjectName: String,
    academicYear: String = "",
    onBack: () -> Unit,
    vm: AssistantAttendanceViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val strings = LocalStrings.current
    var generateOpen by remember { mutableStateOf(false) }
    var scanSessionId by remember { mutableStateOf<Int?>(null) }
    var tab by remember { mutableStateOf(0) }   // 0 = active sessions, 1 = closed
    var query by remember { mutableStateOf("") }

    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    BackHandler(enabled = generateOpen) { generateOpen = false }
    BackHandler(enabled = scanSessionId != null) { scanSessionId = null }
    BackHandler(enabled = state.activeQr != null) { vm.dismissQr() }
    BackHandler(enabled = state.sheetSessionId != null) { vm.closeManual() }

    // Frosted backdrop while any sheet (generate QR / QR display / manual
    // attendance / scan students) is open — mirrors the command-palette overlay pattern.
    val anySheetOpen = generateOpen || scanSessionId != null || state.activeQr != null || state.sheetSessionId != null

    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (anySheetOpen) 14.dp else 0.dp,
        animationSpec = rs.tapizlabs.lms.ui.theme.Motion.enterTween(200),
        label = "attendanceBackdropBlur",
    )

    // Ticking clock so a session that crosses its QR-expiry re-splits from "Aktivne" to
    // "Zatvorene" in real time (isLive depends on the wall clock, not on state.sessions).
    var nowTick by remember { mutableStateOf(0L) }
    val anyLive = remember(state.sessions, nowTick) { state.sessions.any { it.isLive } }
    LaunchedEffect(anyLive) {
        while (anyLive) {
            kotlinx.coroutines.delay(1000)
            nowTick = System.currentTimeMillis()
        }
    }

    val activeCount = remember(state.sessions, nowTick) { state.sessions.count { it.isLive } }
    val closedCount = state.sessions.size - activeCount
    val visible = remember(state.sessions, tab, query, nowTick) {
        state.sessions
            .filter { (tab == 0) == it.isLive }
            .filter { s ->
                query.isBlank() ||
                    s.sessionType.contains(query, ignoreCase = true) ||
                    s.sessionNumber.toString().contains(query)
            }
    }

    Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                    Row(
                        modifier = Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 20.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        AppTopBar(onBack = onBack, title = subjectName, subtitle = academicYear.ifBlank { strings.navAttendanceTitle }, modifier = Modifier.weight(1f))
                        CircleIconButton(Icons.Outlined.Add, onClick = { generateOpen = true }, contentDescription = strings.assistantGenerateQrDescription)
                    }
                }
            },
        ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            // Extra top gap so content "breathes" below the floating header.
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            if (state.loading) {
                item { SkeletonList(count = 4) }
            } else if (state.sessions.isEmpty()) {
                item {
                    EmptyState(
                        strings.assistantNoSessionsTitle,
                        strings.assistantNoSessionsSubtitle,
                        icon = Icons.Outlined.QrCode2,
                    )
                }
            } else {
                // Tabs first, then search.
                item {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab(strings.assistantTabActive, Icons.AutoMirrored.Outlined.EventNote, activeCount),
                            SegmentTab(strings.assistantTabClosed, Icons.Outlined.History, closedCount),
                        ),
                        selectedIndex = tab,
                        onSelect = { tab = it },
                    )
                }
                if (state.sessions.size > 6) {
                    item {
                        InlineSearchField(
                            value = query,
                            onValueChange = { query = it },
                            placeholder = strings.assistantSearchSessionsPlaceholder,
                        )
                    }
                }
                if (visible.isEmpty()) {
                    item {
                        EmptyState(
                            if (query.isNotBlank()) strings.searchNoResultsTitle else if (tab == 0) strings.assistantLiveSessionsEmptyTitle else strings.assistantNoClosedSessionsTitle,
                            if (query.isNotBlank()) strings.assistantNoResultsSessionSubtitle else strings.assistantSessionsWillAppearHint,
                            icon = Icons.Outlined.QrCode2,
                        )
                    }
                } else {
                    items(visible, key = { it.id }) { session ->
                        SessionCard(
                            session = session,
                            busy = state.busy,
                            modifier = Modifier.animateItem(),
                            onShowQr = { vm.rotate(session.id) },
                            onManual = { vm.openManual(session.id) },
                            onScanStudents = { scanSessionId = session.id },
                            onInvalidate = { vm.invalidate(session.id) },
                        )
                    }
                }
            }
        }
        }
    }

    GenerateQrSheet(
        visible = generateOpen,
        busy = state.busy,
        onDismiss = { generateOpen = false },
        onGenerate = { number, type ->
            vm.generate(number, type)
            generateOpen = false
        },
    )

    QrDisplaySheet(
        qr = state.activeQr,
        busy = state.busy,
        subjectName = subjectName,
        academicYear = academicYear,
        onDismiss = { vm.dismissQr() },
        onRotate = { vm.activeQrSessionId()?.let(vm::rotate) },
        onInvalidate = { vm.activeQrSessionId()?.let(vm::invalidate) },
    )

    ManualAttendanceSheet(
        state = state,
        onDismiss = { vm.closeManual() },
        onToggle = vm::togglePresent,
        onMarkAll = vm::markAllPresent,
    )

    // Continuous scan of students' personal "Moj QR" codes for one session —
    // complements the projected session QR (e.g. a student with a dead camera).
    val scanSession = state.sessions.firstOrNull { it.id == scanSessionId }
    SheetOverlay(
        visible = scanSessionId != null,
        title = strings.assistantScanStudentsTitle,
        subtitle = scanSession?.let { s ->
            val typeLabel = s.sessionType.ifBlank { null }?.let { strings.sessionTypeLabel(it) }
            listOfNotNull(typeLabel, strings.assistantSessionNumberFormat(s.sessionNumber)).joinToString(" · ")
        },
        // No reload needed on dismiss: each successful scan already invalidated that
        // session's attendance cache, so the manual sheet re-fetches fresh data.
        onDismiss = { scanSessionId = null },
        heightFraction = null,  // wrap the compact scanner content
    ) {
        scanSessionId?.let { AssistantScanSheetContent(sessionId = it) }
    }
}

@Composable
private fun SessionCard(
    session: ManagedSession,
    busy: Boolean,
    onShowQr: () -> Unit,
    onManual: () -> Unit,
    onScanStudents: () -> Unit,
    onInvalidate: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    GlassCard(modifier = modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) {
                    Text("${session.sessionNumber}", style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
                }
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Text(
                        session.sessionType.ifBlank { null }?.let { strings.sessionTypeLabel(it) } ?: strings.assistantSessionNumberFormat(session.sessionNumber),
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textPrimary,
                        maxLines = 1,
                    )
                    Text(
                        strings.assistantSessionNumberFormat(session.sessionNumber),
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                    )
                }
                if (session.isLive) StatusChip(strings.assistantStatusActive, ChipTone.Success)
                else StatusChip(strings.assistantStatusClosed, ChipTone.Muted)
            }

            // Manual entry + scan-students work for any session (the reverse-QR flow
            // doesn't depend on a live projected QR); QR rotation/close are live-only.
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SmallAction(Icons.Outlined.EditNote, strings.assistantAttendanceAction, AppColors.primary, Modifier.weight(1f), enabled = !busy, onClick = onManual)
                SmallAction(Icons.Outlined.QrCodeScanner, strings.assistantScanStudentsAction, AppColors.primary, Modifier.weight(1f), enabled = !busy, onClick = onScanStudents)
            }
            if (session.isLive) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SmallAction(Icons.Outlined.QrCode2, strings.assistantNewQrAction, AppColors.primary, Modifier.weight(1f), enabled = !busy, onClick = onShowQr)
                    SmallAction(Icons.Outlined.Close, strings.actionClose, AppColors.coral, Modifier.weight(1f), enabled = !busy, onClick = onInvalidate)
                }
            }
        }
    }
}

@Composable
private fun SmallAction(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    tint: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(tint.copy(alpha = 0.10f))
            .then(if (enabled) Modifier.clickableNoRipple(onClick) else Modifier)
            .padding(vertical = 10.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = label, tint = tint, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(6.dp))
        Text(label, color = tint, style = MaterialTheme.typography.labelLarge)
    }
}
