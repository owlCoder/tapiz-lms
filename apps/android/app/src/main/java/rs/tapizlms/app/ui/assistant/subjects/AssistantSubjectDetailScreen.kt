package rs.tapizlms.app.ui.assistant.subjects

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.Grading
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.PersonRemove
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Unarchive
import androidx.compose.ui.graphics.vector.ImageVector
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.AttendanceStats
import rs.tapizlms.app.data.model.EnrolledStudent
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.ChartLegendRow
import rs.tapizlms.app.ui.components.ChipTone
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassGhostButton
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StatusChip
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.gating.LockableNavRow
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantSubjectDetailScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    onOpenAttendance: () -> Unit,
    onOpenScores: () -> Unit,
    onOpenForms: () -> Unit,
    onFormsLocked: () -> Unit,
    onOpenAnalytics: () -> Unit,
    onAnalyticsLocked: () -> Unit,
    vm: AssistantSubjectDetailViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val entitlements = rs.tapizlms.app.ui.gating.LocalEntitlements.current
    val analyticsUnlocked = entitlements.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.ANALYTICS)
    val formsUnlocked = entitlements.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.FORMS)
    var editOpen by remember { mutableStateOf(false) }
    var addOpen by remember { mutableStateOf(false) }

    LaunchedEffect(subjectId) { vm.bind(subjectId, subjectName) }

    // Surface mutation results as a toast.
    LaunchedEffect(state.message) {
        state.message?.let { toast.success(it); vm.consumeMessage() }
    }

    BackHandler(enabled = editOpen) { editOpen = false }
    BackHandler(enabled = addOpen) { addOpen = false }

    val subject = state.subject
    val archived = subject?.isActive == false

    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            // Extra top gap so content sits clearly below the floating header.
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 120.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            // Info card.
            item {
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                subject?.name.orEmpty().ifBlank { subjectName },
                                style = MaterialTheme.typography.titleLarge,
                                color = AppColors.textPrimary,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.weight(1f),
                            )
                            if (archived) StatusChip("Arhiviran", ChipTone.Muted)
                            else StatusChip("Aktivan", ChipTone.Success)
                        }
                        Text(
                            listOfNotNull(
                                subject?.code?.ifBlank { null },
                                subject?.academicYear?.ifBlank { null },
                                subject?.smer?.ifBlank { null },
                            ).joinToString(" · ").ifBlank { "—" },
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )
                    }
                }
            }

            // Detalji — edit / archive actions, right under the subject info.
            item { SectionHeader("Detalji", Icons.Outlined.Tune) }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    GlassGhostButton(
                        text = "Izmeni",
                        icon = Icons.Outlined.Edit,
                        onClick = { editOpen = true },
                        modifier = Modifier.weight(1f),
                    )
                    if (archived) {
                        GlassGhostButton(
                            text = "Aktiviraj",
                            icon = Icons.Outlined.Unarchive,
                            onClick = { vm.activate() },
                            enabled = !state.busy,
                            modifier = Modifier.weight(1f),
                        )
                    } else {
                        GlassGhostButton(
                            text = "Arhiviraj",
                            icon = Icons.Outlined.Archive,
                            onClick = { vm.archive(onArchived = onBack) },
                            enabled = !state.busy,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }

            // Attendance charts — present/absent donut + counts. Only when the
            // analytics stats resolved (gated 'analytics'); otherwise hidden.
            state.stats?.takeIf { it.totalSessions > 0 }?.let { stats ->
                item { SectionHeader("Grafici", Icons.Outlined.BarChart) }
                item { AttendanceSummaryCard(stats) }
            }

            // Quick views: attendance, scores, forms, analytics (forms+analytics gated).
            item { SectionHeader("Pregledi", Icons.Outlined.Dashboard) }
            item {
                ViewRow(Icons.Outlined.QrCode2, "Prisustvo i QR", "Sesije, QR i ručni unos", unlocked = true, onClick = onOpenAttendance, onLocked = {})
            }
            item {
                ViewRow(Icons.AutoMirrored.Outlined.Grading, "Poeni", "Tabele poena (pregled)", unlocked = true, onClick = onOpenScores, onLocked = {})
            }
            item {
                ViewRow(Icons.AutoMirrored.Outlined.Assignment, "Forme", "Pregled formi i statistike", unlocked = formsUnlocked, onClick = onOpenForms, onLocked = onFormsLocked)
            }
            item {
                ViewRow(Icons.Outlined.BarChart, "Analitika", "Grafici prisustva", unlocked = analyticsUnlocked, onClick = onOpenAnalytics, onLocked = onAnalyticsLocked)
            }

            // Roster header + add.
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    SectionHeader("Studenti (${state.roster.size})", Icons.Outlined.Group, modifier = Modifier.weight(1f))
                    GlassGhostButton(
                        text = "Dodaj",
                        icon = Icons.Outlined.PersonAdd,
                        onClick = { vm.resetPicker(); addOpen = true },
                        modifier = Modifier.padding(start = 8.dp),
                    )
                }
            }

            if (state.loading) {
                item { SkeletonList(count = 5) }
            } else if (state.roster.isEmpty()) {
                item {
                    EmptyState(
                        "Nema upisanih studenata",
                        "Dodaj studente dugmetom „Dodaj“.",
                        icon = Icons.Outlined.Group,
                    )
                }
            } else {
                items(state.roster, key = { it.id }) { enrollment ->
                    RosterRow(enrollment, enabled = !state.busy) { vm.unenroll(enrollment.student.id) }
                }
            }
        }

        AppTopBar(
            onBack = onBack,
            title = subject?.name.orEmpty().ifBlank { subjectName },
            subtitle = "Predmet",
            insetTop = true,
            modifier = Modifier.padding(horizontal = 20.dp),
        )
    }

    EditSubjectSheet(
        visible = editOpen,
        subject = subject,
        busy = state.busy,
        onDismiss = { editOpen = false },
        onSave = { vm.save(it); editOpen = false },
    )

    AddStudentsSheet(
        visible = addOpen,
        state = state,
        onDismiss = { addOpen = false },
        onQuery = vm::setPickerQuery,
        onToggle = vm::toggleSelected,
        onConfirm = { vm.enrollSelected(onDone = { addOpen = false }) },
    )
}

@Composable
private fun RosterRow(enrollment: EnrolledStudent, enabled: Boolean, onRemove: () -> Unit) {
    val s = enrollment.student
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(s.fullName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                Text(
                    listOfNotNull(
                        s.indexNumber.takeIf { it > 0 }?.let { "#$it" },
                        s.smer.ifBlank { null },
                        s.grupa?.let { "gr. $it" },
                    ).joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .background(AppColors.coral.copy(alpha = 0.12f))
                    .clickableNoRipple { if (enabled) onRemove() }
                    .padding(8.dp),
            ) {
                Icon(Icons.Outlined.PersonRemove, contentDescription = "Otpiši", tint = AppColors.coral, modifier = Modifier.size(18.dp))
            }
        }
    }
}

/** A subject-view shortcut row that gates on a feature (delegates to LockableNavRow). */
@Composable
private fun ViewRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    unlocked: Boolean,
    onClick: () -> Unit,
    onLocked: () -> Unit,
) {
    LockableNavRow(icon = icon, title = title, subtitle = subtitle, unlocked = unlocked, onClick = onClick, onLocked = onLocked)
}

/** Present/absent attendance donut + counts for the subject, mirroring the student detail chart. */
@Composable
private fun AttendanceSummaryCard(stats: AttendanceStats) {
    val maxPossible = (stats.totalSessions * stats.totalStudents).coerceAtLeast(0)
    val present = stats.totalAttendances.coerceAtLeast(0)
    val absent = (maxPossible - present).coerceAtLeast(0)
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AttendanceDonut(attended = present, missed = absent, caption = "popunjenost")
            Column(Modifier.padding(start = 18.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                ChartLegendRow(AppColors.mint, "Prisutni", present.toString())
                ChartLegendRow(AppColors.coral, "Odsutni", absent.toString())
                ChartLegendRow(AppColors.primary, "Sesije", stats.totalSessions.toString())
            }
        }
    }
}
