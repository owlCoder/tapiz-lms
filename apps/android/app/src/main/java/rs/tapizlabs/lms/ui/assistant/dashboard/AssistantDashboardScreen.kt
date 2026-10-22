package rs.tapizlabs.lms.ui.assistant.dashboard

import kotlinx.coroutines.isActive
import androidx.lifecycle.repeatOnLifecycle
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Insights
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Search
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.assistant.subjects.AssistantSubjectsViewModel
import rs.tapizlabs.lms.ui.assistant.subjects.SubjectTurnout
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
import rs.tapizlabs.lms.ui.home.greetingEyebrow
import rs.tapizlabs.lms.ui.home.todayLabel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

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
    onOpenForms: () -> Unit,
    onFormsLocked: () -> Unit,
    onOpenTodos: () -> Unit,
    onOpenOfficeHours: () -> Unit,
    onOpenReports: () -> Unit,
    onReportsLocked: () -> Unit,
    onAvatar: () -> Unit,
    onOpenNews: () -> Unit,
    onOpenCalendar: () -> Unit,
    onOpenTeams: () -> Unit,
    experienceVm: rs.tapizlabs.lms.ui.personalization.ExperienceViewModel = hiltViewModel(),
    onOverlayVisibilityChanged: (Boolean) -> Unit = {},
    vm: AssistantSubjectsViewModel = hiltViewModel(),
    dashboardVm: AssistantDashboardViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val dashboardState by dashboardVm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val experience by experienceVm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val dashboardHazeState = LocalChromeHazeState.current ?: remember { HazeState() }
    val formsUnlocked = rs.tapizlabs.lms.ui.gating.LocalEntitlements.current.hasFeature(rs.tapizlabs.lms.data.model.FeatureKeys.FORMS)
    val analyticsUnlocked = rs.tapizlabs.lms.ui.gating.LocalEntitlements.current.hasFeature(rs.tapizlabs.lms.data.model.FeatureKeys.ANALYTICS)
    var searchOpen by remember { mutableStateOf(false) }

    androidx.activity.compose.BackHandler(enabled = searchOpen) { searchOpen = false }

    var toolsOpen by remember { mutableStateOf(false) }
    val lockedTools = buildSet { if (!formsUnlocked) add("forms"); if (!analyticsUnlocked) add("reports") }
    val openTool: (String) -> Unit = { id -> when (id) {
        "teams" -> onOpenTeams()
        "todos" -> onOpenTodos()
        "office_hours" -> onOpenOfficeHours()
        "forms" -> if (formsUnlocked) onOpenForms() else onFormsLocked()
        "reports" -> if (analyticsUnlocked) onOpenReports() else onReportsLocked()
        "news" -> onOpenNews()
        "academic-calendar" -> onOpenCalendar()
    } }
    val anyOverlayOpen = state.qrCreateOpen || state.liveSessionsOpen || searchOpen || toolsOpen
    LaunchedEffect(anyOverlayOpen) {
        onOverlayVisibilityChanged(anyOverlayOpen)
    }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    val lifecycleOwner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    LaunchedEffect(state.liveSessionCount > 0, lifecycleOwner) {
        if (state.liveSessionCount > 0) {
            lifecycleOwner.lifecycle.repeatOnLifecycle(androidx.lifecycle.Lifecycle.State.STARTED) {
                while (kotlinx.coroutines.currentCoroutineContext().isActive) {
                    vm.pruneExpiredLiveSessions()
                    kotlinx.coroutines.delay(1000)
                }
            }
        }
    }
    androidx.compose.runtime.DisposableEffect(Unit) { onDispose { onOverlayVisibilityChanged(false) } }

    Refreshable(
        refreshing = state.refreshing,
        onRefresh = { vm.refresh(); dashboardVm.load(); dashboardVm.setActivityPage(1) },
        modifier = Modifier,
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
                    Text("TAPIZ LMS", style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(3.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            strings.assistantDashboardTab,
                            modifier = Modifier.weight(1f),
                            style = MaterialTheme.typography.titleLarge,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                        )
                        Spacer(Modifier.size(12.dp))
                        CircleIconButton(Icons.Outlined.Search, onClick = { searchOpen = true }, contentDescription = strings.searchDescription)
                        Spacer(Modifier.size(10.dp))
                        InitialsAvatar(name = displayName, onClick = onAvatar, size = 44.dp)
                    }

                }
                }
            },
        ) { innerPadding ->
        Box(Modifier.fillMaxSize()) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(dashboardHazeState).then(Modifier.testTag("assistant-home-list")),
                contentPadding = PaddingValues(
                    start = 20.dp, end = 20.dp,
                    top = innerPadding.calculateTopPadding() + 12.dp,
                    bottom = 116.dp,
                ),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {

            item {
                rs.tapizlabs.lms.ui.components.DashboardHero(
                    greeting = greetingEyebrow(), name = displayName, date = todayLabel(),
                    institution = listOfNotNull(dashboardState.facultyName, dashboardState.universityName).joinToString(" · "),
                )
            }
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

            // Live QR sessions strip when something is happening right now; otherwise
            // a "start a session" CTA so the dashboard always offers the next action
            // instead of leaving an empty gap below the KPIs.
            if (state.liveSessionCount > 0) {
                item { LiveSessionsStrip(state.liveSessionCount, onClick = vm::openLiveSessions) }
            } else {
                item { StartSessionCta(onClick = vm::openQrCreate) }
            }

            item(key = "tools") {
                rs.tapizlabs.lms.ui.personalization.DashboardTools(
                    assistant = true, locked = lockedTools, onOpenCatalog = { toolsOpen = true }, onOpen = openTool,
                )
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
            if (!dashboardState.analyticsLocked && experience.assistantInsights) {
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

            if (experience.assistantActivity) {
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
            }

            }
        }
        }
    }

    rs.tapizlabs.lms.ui.personalization.FeatureHubOverlay(
        visible = toolsOpen, assistant = true, locked = lockedTools,
        onDismiss = { toolsOpen = false }, onOpen = { toolsOpen = false; openTool(it) },
    )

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
        LazyColumn(
            modifier = Modifier.weight(1f, fill = false).fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (sessions.isEmpty()) {
                item { EmptyState(strings.assistantLiveSessionsEmptyTitle, strings.assistantLiveSessionsEmptySubtitle, icon = Icons.Outlined.QrCode2) }
            } else {
                items(sessions, key = { "${it.subject.id}:${it.qr.sessionId}" }) { session ->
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

/**
 * Shown in place of the KPI/attendance/monthly sections when 'analytics' isn't in
 * the plan.
 */
@Composable
private fun AnalyticsLockedCard() {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.cardSubtle),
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
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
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
