package rs.tapizlabs.lms.ui.assistant.dashboard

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
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.tween
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.automirrored.outlined.TrendingUp
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Insights
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.assistant.subjects.AssistantSubjectsViewModel
import rs.tapizlabs.lms.ui.assistant.subjects.DashboardOverview
import rs.tapizlabs.lms.ui.assistant.subjects.SubjectTurnout
import rs.tapizlabs.lms.ui.components.AttendanceGauge
import rs.tapizlabs.lms.ui.components.ChartLegendRow
import rs.tapizlabs.lms.ui.components.CircleIconButton
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.InitialsAvatar
import rs.tapizlabs.lms.ui.components.LocalChromeHazeState
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StackedAttendanceBar
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.gating.LockBadge
import rs.tapizlabs.lms.ui.home.greetingEyebrow
import rs.tapizlabs.lms.ui.home.todayLabel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Assistant home — the assistant twin of the student [HomeScreen]: the same shell
 * (account avatar, greeting + name + date), a quick-stats
 * hero, two shortcuts, and a searchable subject list. Reuses [AssistantSubjectsViewModel]'s
 * cached lists, so the dashboard and the Subjects tab share one repository cache.
 */
@Composable
fun AssistantDashboardScreen(
    displayName: String,
    onOpenSubject: (Subject) -> Unit,
    onOpenSubjects: () -> Unit,
    onOpenAttendance: () -> Unit,
    onOpenForms: () -> Unit,
    onFormsLocked: () -> Unit,
    onOpenTodos: () -> Unit,
    onOpenOfficeHours: () -> Unit,
    onOpenSettings: () -> Unit,
    onAvatar: () -> Unit,
    onOverlayVisibilityChanged: (Boolean) -> Unit = {},
    vm: AssistantSubjectsViewModel = hiltViewModel(),
    dashboardVm: AssistantDashboardViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val dashboardState by dashboardVm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val toast = LocalToast.current
    val dashboardHazeState = LocalChromeHazeState.current ?: remember { HazeState() }
    val formsUnlocked = rs.tapizlabs.lms.ui.gating.LocalEntitlements.current.hasFeature(rs.tapizlabs.lms.data.model.FeatureKeys.FORMS)
    var searchOpen by remember { mutableStateOf(false) }

    androidx.activity.compose.BackHandler(enabled = searchOpen) { searchOpen = false }

    val anyOverlayOpen = state.qrCreateOpen || state.liveSessionsOpen || searchOpen
    LaunchedEffect(anyOverlayOpen) {
        onOverlayVisibilityChanged(anyOverlayOpen)
    }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    // While any session is live, tick once a second and drop expired ones so the
    // "Aktivne sesije" count/strip/list update the moment a QR window elapses.
    LaunchedEffect(state.liveSessionCount > 0) {
        while (state.liveSessionCount > 0) {
            kotlinx.coroutines.delay(1000)
            vm.pruneExpiredLiveSessions()
        }
    }

    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (anyOverlayOpen) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "dashboardOverlayBlur",
    )

    Refreshable(
        refreshing = state.refreshing,
        onRefresh = vm::refresh,
        modifier = Modifier.blur(backdropBlur),
    ) {
        // A real Scaffold measures topBar itself and hands the content the exact
        // padding it needs — no more manually guessing/measuring the greeting
        // header's height (that approach kept drifting from the header's real
        // size across devices/status-bar heights; same pattern Tapiz Boards
        // uses, 2026-07-04).
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(dashboardHazeState) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .statusBarsPadding()
                        .padding(horizontal = 20.dp, vertical = 8.dp),
                ) {
                    Text(greetingEyebrow(), style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(3.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            displayName,
                            modifier = Modifier.weight(1f),
                            style = MaterialTheme.typography.headlineMedium,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                        )
                        Spacer(Modifier.size(12.dp))
                        CircleIconButton(Icons.Outlined.Search, onClick = { searchOpen = true }, contentDescription = strings.searchDescription)
                        Spacer(Modifier.size(10.dp))
                        InitialsAvatar(name = displayName, onClick = onAvatar, size = 44.dp)
                    }
                    Text(todayLabel(), style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
                }
            },
        ) { innerPadding ->
        Box(Modifier.fillMaxSize()) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(dashboardHazeState),
                contentPadding = PaddingValues(
                    start = 20.dp, end = 20.dp,
                    top = innerPadding.calculateTopPadding() + 12.dp,
                    bottom = 116.dp,
                ),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {

            state.error?.let { item { ErrorBanner(it) } }

            // While the dashboard loads, show one full-page skeleton (not a
            // half-built layout) so the whole screen settles in together — gates on
            // BOTH view models (matches web's single combined loading wave) and this
            // app's existing custom loading-animation screen pattern, which also
            // waits for all data before revealing a screen.
            if (state.loading || dashboardState.loading) {
                item { SkeletonList(count = 6) }
                return@LazyColumn
            }

            // Identity strip — assistant's institution (university/faculty) + a live
            // clock, replacing a redundant occupancy/session-count readout (both
            // numbers are already shown elsewhere: turnout in the Pregled gauge below,
            // live sessions in the CTA/live strip right under this).
            item {
                InstitutionClockStrip(
                    universityName = dashboardState.universityName,
                    facultyName = dashboardState.facultyName,
                )
            }

            // Live QR sessions strip when something is happening right now; otherwise
            // a "start a session" CTA so the dashboard always offers the next action
            // instead of leaving an empty gap below the KPIs.
            if (state.liveSessionCount > 0) {
                item { LiveSessionsStrip(state.liveSessionCount, onClick = vm::openLiveSessions) }
            } else {
                item { StartSessionCta(onClick = vm::openQrCreate) }
            }

            // Quick actions grid — assistant's main tools, right after the CTA/live strip.
            item { SectionHeader(strings.homeSectionQuickActions, Icons.Outlined.Bolt, modifier = Modifier.fillMaxWidth()) }
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CompactQuickAction(strings.homeQuickActionSubjects, Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onClick = onOpenSubjects)
                        CompactQuickAction(strings.assistantQuickActionTodos, Icons.Outlined.CheckCircle, Modifier.weight(1f), onClick = onOpenTodos)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CompactQuickAction(strings.assistantQuickActionOfficeHours, Icons.AutoMirrored.Outlined.EventNote, Modifier.weight(1f), onClick = onOpenOfficeHours)
                        CompactQuickAction(
                            strings.subjectTabForms, Icons.AutoMirrored.Outlined.Assignment, Modifier.weight(1f),
                            locked = !formsUnlocked,
                        ) { if (formsUnlocked) onOpenForms() else onFormsLocked() }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CompactQuickAction(strings.assistantQuickActionCreateQr, Icons.Outlined.QrCode2, Modifier.weight(1f), onClick = vm::openQrCreate)
                        CompactQuickAction(strings.navSettingsTitle, Icons.Outlined.Settings, Modifier.weight(1f), onClick = onOpenSettings)
                    }
                }
            }

            // 01 — KPI grid + sparklines, gated behind the same 'analytics' feature
            // flag as the existing Pregled section below (plan-tier consistency),
            // even though the report endpoints themselves aren't server-gated.
            item { SectionHeader(strings.assistantKpiSectionTitle, Icons.Outlined.Insights, modifier = Modifier.fillMaxWidth()) }
            if (dashboardState.analyticsLocked) {
                item { AnalyticsLockedCard() }
            } else {
                item { DashboardKpiGrid(dashboardState.kpis) }
            }

            // Top subjects by turnout — per-subject comparison bars.
            val top = state.overview.topSubjects
            if (!state.overview.loading && !state.overview.locked && top.isNotEmpty()) {
                item { SectionHeader(strings.assistantTopSubjectsHeader, Icons.Outlined.BarChart, modifier = Modifier.fillMaxWidth()) }
                item {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                            top.forEach { t -> SubjectTurnoutRow(t, onClick = { onOpenSubject(t.subject) }) }
                        }
                    }
                }
            }

            // 02 — session-type-tabbed bar chart + paginated subjects-by-attendance table.
            if (!dashboardState.analyticsLocked) {
                item { SectionHeader(strings.assistantAttendanceSubjectsSectionTitle, Icons.Outlined.BarChart, modifier = Modifier.fillMaxWidth()) }
                item {
                    AttendanceSubjectsSection(
                        weeklyReports = dashboardState.weeklyReports,
                        sessionTypeTab = dashboardState.sessionTypeTab,
                        subjectsPage = dashboardState.subjectsPage,
                        onTabChange = dashboardVm::setSessionTypeTab,
                        onPageChange = dashboardVm::setSubjectsPage,
                    )
                }

                // 03 — monthly-by-subject table + at-risk students table.
                item { SectionHeader(strings.assistantMonthlySectionTitle, Icons.Outlined.CalendarMonth, modifier = Modifier.fillMaxWidth()) }
                item {
                    MonthlyAtRiskSection(
                        monthlyReports = dashboardState.monthlyReports,
                        monthlyPage = dashboardState.monthlyPage,
                        onMonthlyPageChange = dashboardVm::setMonthlyPage,
                    )
                }
            }

            // 04 — recent activity feed (server-paginated, ungated — activity-log
            // isn't an analytics surface).
            item { SectionHeader(strings.assistantActivitySectionTitle, Icons.Outlined.History, modifier = Modifier.fillMaxWidth()) }
            item {
                RecentActivitySection(
                    entries = dashboardState.activityEntries,
                    page = dashboardState.activityPage,
                    totalPages = dashboardState.activityTotalPages,
                    onPageChange = dashboardVm::setActivityPage,
                )
            }

            // Aggregated attendance overview — the graphics hero (gauge + legend).
            item { SectionHeader(strings.attendanceTabOverview, Icons.Outlined.Insights, modifier = Modifier.fillMaxWidth()) }
            item { OverviewSection(state.overview) }

            }
        }
        }
    }

    // "Kreiraj QR" quick-create overlay: pick subject + type + number → QR.
    CreateQrOverlay(
        visible = state.qrCreateOpen,
        subjects = state.active,
        creating = state.qrCreating,
        createdQr = state.createdQr,
        busy = state.qrBusy,
        qrSubject = state.createdQrSubject,
        onCreate = vm::createQr,
        onRotate = vm::rotateQr,
        onInvalidate = vm::closeQrSession,
        onDismiss = vm::backFromQr,
    )

    // Live-sessions picker: tap a subject to open its rotating QR right here.
    LiveSessionsOverlay(
        visible = state.liveSessionsOpen,
        sessions = state.liveSessions,
        onPick = vm::showLiveSession,
        onDismiss = vm::closeLiveSessions,
    )

    // Command-palette search over the assistant's subjects (student-parity look).
    AssistantSearchOverlay(
        visible = searchOpen,
        subjects = state.active,
        onOpenSubject = { searchOpen = false; onOpenSubject(it) },
        onDismiss = { searchOpen = false },
    )
}

@Composable
private fun LiveSessionsOverlay(
    visible: Boolean,
    sessions: List<rs.tapizlabs.lms.ui.assistant.subjects.LiveSession>,
    onPick: (rs.tapizlabs.lms.ui.assistant.subjects.LiveSession) -> Unit,
    onDismiss: () -> Unit,
) {
    val strings = LocalStrings.current
    rs.tapizlabs.lms.ui.components.SheetOverlay(
        visible = visible,
        title = strings.assistantActiveSessionsLabel,
        onDismiss = onDismiss,
        heightFraction = null,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (sessions.isEmpty()) {
                EmptyState(strings.assistantLiveSessionsEmptyTitle, strings.assistantLiveSessionsEmptySubtitle, icon = Icons.Outlined.QrCode2)
            } else {
                sessions.forEach { session ->
                    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = { onPick(session) }) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.mint.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.mint, modifier = Modifier.size(20.dp)) }
                            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                                // Session type leads so a subject running several types at once
                                // (Predavanja, Auditorne vežbe…) reads as distinct rows.
                                Text(
                                    session.qr.sessionType.ifBlank { null }?.let { strings.sessionTypeLabel(it) } ?: strings.assistantSessionNumberFormat(session.qr.sessionNumber),
                                    style = MaterialTheme.typography.titleMedium,
                                    color = AppColors.textPrimary,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                )
                                Text(
                                    listOfNotNull(
                                        session.subject.name.ifBlank { null },
                                        strings.assistantSessionNumberFormat(session.qr.sessionNumber).takeIf { session.qr.sessionNumber > 0 },
                                    ).joinToString(" · "),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textMuted,
                                    maxLines = 1,
                                )
                            }
                            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CompactQuickAction(
    label: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    locked: Boolean = false,
    onClick: () -> Unit,
) {
    val iconTint = if (locked) AppColors.textMuted else AppColors.primary
    val iconBg = if (locked) AppColors.cardSubtle else AppColors.accentSoft
    val labelColor = if (locked) AppColors.textMuted else AppColors.textPrimary
    GlassCard(
        modifier = modifier,
        onClick = onClick,
        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
    ) {
        Box(Modifier.fillMaxSize()) {
            // Mini decorative doodle bleeding off the bottom-right corner — low-alpha,
            // clipped to the card, well behind the Row content. Skipped when locked:
            // the lock badge already occupies that corner's visual weight.
            if (!locked) {
                Icon(
                    icon,
                    contentDescription = null,
                    tint = AppColors.primary.copy(alpha = if (AppColors.isDark) 0.20f else 0.10f),
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .offset(x = 16.dp, y = 12.dp)
                        .size(34.dp)
                        .rotate(-10f),
                )
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(iconBg),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(18.dp))
                }
                Text(
                    text = label,
                    modifier = Modifier.padding(start = 10.dp).weight(1f),
                    style = MaterialTheme.typography.labelLarge,
                    color = labelColor,
                    maxLines = 1,
                )
                if (locked) LockBadge()
            }
        }
    }
}

/**
 * Aggregated attendance hero: a donut of overall present-vs-absent fill across all
 * active subjects, with a legend and three count-up mini stats. Degrades to a
 * skeleton while loading, an upsell when 'analytics' is locked, and an empty hint
 * when there's no attendance yet — so the dashboard always shows something sane.
 */
@Composable
private fun OverviewSection(overview: DashboardOverview) {
    val strings = LocalStrings.current
    when {
        overview.loading -> GlassCard(modifier = Modifier.fillMaxWidth()) { SkeletonList(count = 1) }
        overview.locked -> GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.cardSubtle),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.Lock, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(22.dp)) }
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text(strings.assistantStatsLockedTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.textSecondary, fontWeight = FontWeight.SemiBold)
                    Text(strings.assistantStatsLockedSubtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }
        }
        !overview.hasData -> GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.BarChart, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text(strings.assistantStatsEmptyTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                    Text(strings.assistantStatsEmptySubtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }
        }
        else -> GlassCard(
            modifier = Modifier.fillMaxWidth(),
            strong = true,
            contentPadding = PaddingValues(16.dp),
        ) {
            val ratio = if (overview.maxPossible > 0) overview.present.toFloat() / overview.maxPossible else 0f
            Row(verticalAlignment = Alignment.CenterVertically) {
                AttendanceGauge(
                    ratio = ratio,
                    modifier = Modifier.weight(1.05f),
                    stroke = 12.dp,
                    caption = strings.chartOccupancyCaption,
                    compact = true,
                )
                Spacer(Modifier.size(16.dp))
                Column(
                    modifier = Modifier.weight(0.95f),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ChartLegendRow(AppColors.mint, strings.attendancePresentPluralLabel, overview.present.toString())
                    ChartLegendRow(AppColors.coral, strings.attendanceAbsentPluralLabel, overview.absent.toString())
                    ChartLegendRow(AppColors.primary, strings.attendanceMaxLabel, overview.maxPossible.toString())
                }
            }
        }
    }
}

/**
 * Shown in place of the KPI/attendance/monthly sections when 'analytics' isn't in
 * the plan — mirrors [OverviewSection]'s existing `locked` treatment so the two
 * gated surfaces read consistently.
 */
@Composable
private fun AnalyticsLockedCard() {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.cardSubtle),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Lock, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(22.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(strings.assistantStatsLockedTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.textSecondary, fontWeight = FontWeight.SemiBold)
                Text(strings.assistantStatsLockedSubtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
        }
    }
}

/** One subject in the top-turnout leaderboard: name, present ratio + a stacked bar. */
@Composable
private fun SubjectTurnoutRow(t: SubjectTurnout, onClick: () -> Unit) {
    val pct = if (t.maxPossible > 0) (t.present * 100 / t.maxPossible) else 0
    Column(
        modifier = Modifier.fillMaxWidth().clickableNoRipple(onClick),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    t.subject.name,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                )
                if (t.subject.academicYear.isNotBlank()) {
                    Text(
                        t.subject.academicYear,
                        style = MaterialTheme.typography.bodySmall,
                        color = AppColors.textMuted,
                        maxLines = 1,
                    )
                }
            }
            Text("$pct%", style = MaterialTheme.typography.titleSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
        }
        StackedAttendanceBar(attended = t.present, missed = t.absent)
    }
}

/** A highlight pill shown when one or more subjects has a live QR session right now. */
@Composable
private fun LiveSessionsStrip(count: Int, onClick: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.mint.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.mint, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    strings.assistantLiveSessionsCountFormat(count),
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(strings.assistantLiveSessionsHint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Box(modifier = Modifier.size(10.dp).clip(RoundedCornerShape(50)).background(AppColors.mint))
        }
    }
}

/**
 * Shown when no QR session is live: a friendly call-to-action that opens the
 * "Kreiraj QR" sheet, so the space under the KPIs invites the next action rather
 * than sitting empty.
 */
@Composable
private fun StartSessionCta(onClick: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    strings.assistantStartSessionTitle,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(strings.assistantStartSessionSubtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}

/**
 * Identity strip: the assistant's university + faculty name (from the assistant
 * profile endpoint) beside a live clock — replaces a redundant occupancy/session
 * readout (both already shown elsewhere on this screen) with information that's
 * actually new: who/where, and a ticking wall clock.
 */
@Composable
private fun InstitutionClockStrip(universityName: String?, facultyName: String?, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    val c = AppColors
    var now by remember { mutableStateOf(java.util.Date()) }
    LaunchedEffect(Unit) {
        while (true) {
            now = java.util.Date()
            kotlinx.coroutines.delay(30_000)
        }
    }
    val timeText = remember(now) {
        java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(now)
    }

    GlassCard(modifier = modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Group, contentDescription = null, tint = c.primary, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    universityName ?: strings.assistantInstitutionUnknown,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (universityName != null) c.textPrimary else c.textMuted,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                )
                if (facultyName != null) {
                    Text(facultyName, style = MaterialTheme.typography.bodySmall, color = c.textMuted, maxLines = 1)
                }
            }
            Spacer(Modifier.size(12.dp))
            Column(horizontalAlignment = Alignment.End) {
                Text(strings.assistantClockLabel, style = MaterialTheme.typography.labelSmall, color = c.textMuted)
                Text(timeText, style = MaterialTheme.typography.titleMedium, color = c.textPrimary, fontWeight = FontWeight.Bold)
            }
        }
    }
}
