package rs.tapizlms.app.ui.assistant.dashboard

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
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Groups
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.assistant.subjects.AssistantSubjectsViewModel
import rs.tapizlms.app.ui.assistant.subjects.DashboardOverview
import rs.tapizlms.app.ui.assistant.subjects.SubjectTurnout
import rs.tapizlms.app.ui.components.AttendanceGauge
import rs.tapizlms.app.ui.components.ChartLegendRow
import rs.tapizlms.app.ui.components.CircleIconButton
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.InitialsAvatar
import rs.tapizlms.app.ui.components.LocalChromeHazeState
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StackedAttendanceBar
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.home.greetingEyebrow
import rs.tapizlms.app.ui.home.todayLabel
import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion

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
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val dashboardHazeState = LocalChromeHazeState.current ?: remember { HazeState() }
    val formsUnlocked = rs.tapizlms.app.ui.gating.LocalEntitlements.current.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.FORMS)
    var query by remember { mutableStateOf("") }
    var searchOpen by remember { mutableStateOf(false) }

    androidx.activity.compose.BackHandler(enabled = searchOpen) { searchOpen = false }

    val anyOverlayOpen = state.qrCreateOpen || state.liveSessionsOpen || searchOpen
    LaunchedEffect(anyOverlayOpen) {
        onOverlayVisibilityChanged(anyOverlayOpen)
    }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    val filtered = remember(state.active, query) {
        if (query.isBlank()) state.active
        else state.active.filter {
            it.name.contains(query, ignoreCase = true) ||
                it.code.contains(query, ignoreCase = true) ||
                it.smer.contains(query, ignoreCase = true)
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
        Box(Modifier.fillMaxSize()) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(dashboardHazeState),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 158.dp, bottom = 116.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {

            state.error?.let { item { ErrorBanner(it) } }

            // Attendance KPI pills — headline turnout + live sessions, both tied to
            // the real stats (replace the old subject-count cards up top).
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    val o = state.overview
                    val turnout = if (o.maxPossible > 0) (o.present * 100 / o.maxPossible) else 0
                    KpiPill(
                        icon = Icons.AutoMirrored.Outlined.TrendingUp,
                        value = if (o.hasData && !o.locked) "$turnout%" else "—",
                        label = "Popunjenost",
                        accent = AppColors.mint,
                        modifier = Modifier.weight(1f),
                    )
                    KpiPill(
                        icon = Icons.Outlined.QrCode2,
                        value = state.liveSessionCount.toString(),
                        label = "Aktivne sesije",
                        accent = if (state.liveSessionCount > 0) AppColors.mint else AppColors.primary,
                        modifier = Modifier.weight(1f),
                        onClick = vm::openLiveSessions.takeIf { state.liveSessionCount > 0 },
                    )
                }
            }

            // Live QR sessions strip — only when something is happening right now.
            if (state.liveSessionCount > 0) {
                item { LiveSessionsStrip(state.liveSessionCount, onClick = vm::openLiveSessions) }
            }

            // Aggregated attendance overview — the graphics hero (gauge + legend).
            item { OverviewSection(state.overview) }

            // Top subjects by turnout — per-subject comparison bars.
            val top = state.overview.topSubjects
            if (!state.overview.loading && !state.overview.locked && top.isNotEmpty()) {
                item { SectionHeader("Najaktivniji predmeti", Icons.Outlined.Insights, modifier = Modifier.fillMaxWidth()) }
                item {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                            top.forEach { t -> SubjectTurnoutRow(t, onClick = { onOpenSubject(t.subject) }) }
                        }
                    }
                }
            }

            item { SectionHeader("Brze prečice", Icons.Outlined.Bolt, modifier = Modifier.fillMaxWidth()) }

            // Compact 2×2 shortcuts keep labels readable while taking roughly a
            // third of the vertical space used by the former icon-over-text tiles.
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CompactQuickAction("Predmeti", Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onOpenSubjects)
                        CompactQuickAction("Kreiraj QR", Icons.Outlined.QrCode2, Modifier.weight(1f), vm::openQrCreate)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CompactQuickAction("Zadaci", Icons.Outlined.CheckCircle, Modifier.weight(1f), onOpenTodos)
                        CompactQuickAction("Konsultacije", Icons.AutoMirrored.Outlined.EventNote, Modifier.weight(1f), onOpenOfficeHours)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CompactQuickAction("Forme", Icons.AutoMirrored.Outlined.Assignment, Modifier.weight(1f)) {
                            if (formsUnlocked) onOpenForms() else onFormsLocked()
                        }
                        CompactQuickAction("Postavke", Icons.Outlined.Settings, Modifier.weight(1f), onOpenSettings)
                    }
                }
            }

            item { SectionHeader("Moji predmeti", Icons.Outlined.Group, modifier = Modifier.fillMaxWidth()) }

            if (state.active.size > 4) {
                item {
                    InlineSearchField(
                        value = query,
                        onValueChange = { query = it },
                        placeholder = "Pretraži predmete",
                    )
                }
            }

                when {
                state.loading -> item { SkeletonList(count = 3) }
                state.active.isEmpty() -> item {
                    EmptyState(
                        "Nema aktivnih predmeta",
                        "Predmeti koje vodiš pojaviće se ovde.",
                        icon = Icons.AutoMirrored.Outlined.MenuBook,
                    )
                }
                filtered.isEmpty() -> item {
                    EmptyState(
                        "Nema rezultata",
                        "Nijedan predmet ne odgovara pretrazi „$query“.",
                        icon = Icons.AutoMirrored.Outlined.MenuBook,
                    )
                }
                else -> items(filtered, key = { it.id }) { subject ->
                    SubjectShortcut(subject, onClick = { onOpenSubject(subject) })
                }
                }
            }

            TopBarScrim(
                modifier = Modifier.align(Alignment.TopCenter),
                height = 146.dp,
                hazeState = dashboardHazeState,
            )
            Column(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .statusBarsPadding()
                    .padding(vertical = 8.dp)
                    .zIndex(2f),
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
                    CircleIconButton(Icons.Outlined.Search, onClick = { searchOpen = true }, contentDescription = "Pretraga")
                    Spacer(Modifier.size(10.dp))
                    InitialsAvatar(name = displayName, onClick = onAvatar, size = 44.dp)
                }
                Text(todayLabel(), style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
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
        onCreate = vm::createQr,
        onRotate = vm::rotateQr,
        onInvalidate = vm::closeQrSession,
        onDismiss = vm::closeQrCreate,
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
    sessions: List<rs.tapizlms.app.ui.assistant.subjects.LiveSession>,
    onPick: (rs.tapizlms.app.ui.assistant.subjects.LiveSession) -> Unit,
    onDismiss: () -> Unit,
) {
    rs.tapizlms.app.ui.components.SheetOverlay(
        visible = visible,
        title = "Aktivne sesije",
        onDismiss = onDismiss,
        heightFraction = null,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (sessions.isEmpty()) {
                EmptyState("Nema aktivnih sesija", "Kreiraj QR da pokreneš sesiju.", icon = Icons.Outlined.QrCode2)
            } else {
                sessions.forEach { session ->
                    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = { onPick(session) }) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.mint.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.mint, modifier = Modifier.size(20.dp)) }
                            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                                Text(
                                    session.subject.name,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = AppColors.textPrimary,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                )
                                Text(
                                    session.qr.sessionType.ifBlank { "Sesija ${session.qr.sessionNumber}" },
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
    onClick: () -> Unit,
) {
    GlassCard(
        modifier = modifier,
        onClick = onClick,
        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
            }
            Text(
                text = label,
                modifier = Modifier.padding(start = 10.dp),
                style = MaterialTheme.typography.labelLarge,
                color = AppColors.textPrimary,
                maxLines = 1,
            )
        }
    }
}

@Composable
private fun SubjectShortcut(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    subject.code.take(2).uppercase().ifBlank { "PR" },
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.primary,
                    fontWeight = FontWeight.Bold,
                )
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1, fontWeight = FontWeight.SemiBold)
                Text(
                    listOfNotNull(subject.code.ifBlank { null }, subject.smer.ifBlank { null }).joinToString(" · ").ifBlank { "—" },
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}

/**
 * Headline KPI pill: a coloured icon chip, a big value and a label. The accent
 * tints both the chip and the value so a "live" KPI (mint) pops from a neutral
 * one (primary). Tappable when [onClick] is non-null.
 */
@Composable
private fun KpiPill(
    icon: ImageVector,
    value: String,
    label: String,
    accent: Color,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
) {
    GlassCard(modifier = modifier, onClick = onClick) {
        Column {
            Box(
                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(11.dp)).background(accent.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(20.dp)) }
            Spacer(Modifier.height(10.dp))
            Text(value, style = MaterialTheme.typography.headlineMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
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
    when {
        overview.loading -> GlassCard(modifier = Modifier.fillMaxWidth()) { SkeletonList(count = 1) }
        overview.locked -> GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.Lock, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text("Statistika prisustva", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                    Text("Analitika nije u tvom planu. Nadogradnja na tapiz.site.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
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
                    Text("Još nema statistike", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                    Text("Prikazaće se čim počneš da beležiš prisustvo.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }
        }
        else -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            GlassCard(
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
                        caption = "popunjenost",
                        compact = true,
                    )
                    Spacer(Modifier.size(16.dp))
                    Column(
                        modifier = Modifier.weight(0.95f),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        ChartLegendRow(AppColors.mint, "Prisutni", overview.present.toString())
                        ChartLegendRow(AppColors.coral, "Odsutni", overview.absent.toString())
                        ChartLegendRow(AppColors.primary, "Maksimum", overview.maxPossible.toString())
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                MiniStat(Icons.Outlined.Groups, "Studenti", overview.totalStudents, Modifier.weight(1f))
                MiniStat(Icons.AutoMirrored.Outlined.EventNote, "Sesije", overview.totalSessions, Modifier.weight(1f))
                MiniStat(Icons.Outlined.BarChart, "Prisustva", overview.totalAttendances, Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun MiniStat(icon: ImageVector, label: String, value: Int, modifier: Modifier = Modifier) {
    val animated by animateIntAsState(targetValue = value, animationSpec = tween(700), label = "miniStat")
    GlassCard(modifier) {
        Column {
            Box(
                modifier = Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp)) }
            Spacer(Modifier.height(8.dp))
            Text(animated.toString(), style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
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
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.mint.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.mint, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    if (count == 1) "1 aktivna sesija" else "$count aktivne sesije",
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Text("QR je trenutno aktivan — otvori prisustvo.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Box(modifier = Modifier.size(10.dp).clip(RoundedCornerShape(50)).background(AppColors.mint))
        }
    }
}
