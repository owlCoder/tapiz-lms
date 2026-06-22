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
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Insights
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.TrendingUp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.assistant.subjects.AssistantSubjectsViewModel
import rs.tapizlms.app.ui.assistant.subjects.DashboardOverview
import rs.tapizlms.app.ui.assistant.subjects.SubjectTurnout
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.AttendanceGauge
import rs.tapizlms.app.ui.components.ChartLegendRow
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StackedAttendanceBar
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.home.QuickAction
import rs.tapizlms.app.ui.home.greetingEyebrow
import rs.tapizlms.app.ui.home.todayLabel
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Assistant home — the assistant twin of the student [HomeScreen]: the same shell
 * (AppTopBar with the account avatar, eyebrow greeting + name + date), a quick-stats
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
    onOpenSettings: () -> Unit,
    onAvatar: () -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val formsUnlocked = rs.tapizlms.app.ui.gating.LocalEntitlements.current.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.FORMS)
    var query by remember { mutableStateOf("") }

    val filtered = remember(state.active, query) {
        if (query.isBlank()) state.active
        else state.active.filter {
            it.name.contains(query, ignoreCase = true) ||
                it.code.contains(query, ignoreCase = true) ||
                it.smer.contains(query, ignoreCase = true)
        }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 50.dp, bottom = 116.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Top bar with the account avatar (edit-profile + logout).
            item { AppTopBar(userName = displayName, onAvatar = onAvatar) }

            // Eyebrow greeting block, exactly like the student dashboard.
            item {
                Column {
                    Text(greetingEyebrow(), style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(3.dp))
                    Text(displayName, style = MaterialTheme.typography.headlineLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(2.dp))
                    Text(todayLabel(), style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }

            state.error?.let { item { ErrorBanner(it) } }

            // Attendance KPI pills — headline turnout + live sessions, both tied to
            // the real stats (replace the old subject-count cards up top).
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    val o = state.overview
                    val turnout = if (o.maxPossible > 0) (o.present * 100 / o.maxPossible) else 0
                    KpiPill(
                        icon = Icons.Outlined.TrendingUp,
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
                        onClick = onOpenAttendance.takeIf { state.liveSessionCount > 0 },
                    )
                }
            }

            // Live QR sessions strip — only when something is happening right now.
            if (state.liveSessionCount > 0) {
                item { LiveSessionsStrip(state.liveSessionCount, onClick = onOpenAttendance) }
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

            // Quick actions — a 2×2 grid. "Kreiraj QR" replaces the old "Prisustvo"
            // tile (and the standalone button), opening the QR-create overlay.
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        QuickAction("Predmeti", Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onOpenSubjects)
                        QuickAction("Kreiraj QR", Icons.Outlined.QrCode2, Modifier.weight(1f), vm::openQrCreate)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        QuickAction("Forme", Icons.AutoMirrored.Outlined.Assignment, Modifier.weight(1f)) {
                            if (formsUnlocked) onOpenForms() else onFormsLocked()
                        }
                        QuickAction("Postavke", Icons.Outlined.Settings, Modifier.weight(1f), onOpenSettings)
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
    }

    // "Kreiraj QR" quick-create overlay: pick subject + type + number → QR.
    CreateQrOverlay(
        visible = state.qrCreateOpen,
        subjects = state.active,
        creating = state.qrCreating,
        createdQr = state.createdQr,
        onCreate = vm::createQr,
        onDismiss = vm::closeQrCreate,
    )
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
            GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    val ratio = if (overview.maxPossible > 0) overview.present.toFloat() / overview.maxPossible else 0f
                    AttendanceGauge(ratio = ratio, caption = "ukupna popunjenost")
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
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
            Text(
                t.subject.name,
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                modifier = Modifier.weight(1f),
            )
            Text("$pct%", style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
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
