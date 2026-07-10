package rs.tapizlabs.lms.ui.assistant.subjects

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
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.Tune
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
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlabs.lms.data.model.AttendanceStats
import rs.tapizlabs.lms.data.model.EnrolledStudent
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.AttendanceDonut
import rs.tapizlabs.lms.ui.components.ChartLegendRow
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.gating.LockableNavRow
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun AssistantSubjectDetailScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    onOpenStudents: (year: String) -> Unit,
    onOpenAttendance: (year: String) -> Unit,
    onOpenAnalytics: () -> Unit,
    onAnalyticsLocked: () -> Unit,
    onDocumentsLocked: () -> Unit,
    vm: AssistantSubjectDetailViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val toast = LocalToast.current
    val entitlements = rs.tapizlabs.lms.ui.gating.LocalEntitlements.current
    val analyticsUnlocked = entitlements.hasFeature(rs.tapizlabs.lms.data.model.FeatureKeys.ANALYTICS)
    var editOpen by remember { mutableStateOf(false) }
    var archiveConfirmOpen by remember { mutableStateOf(false) }
    var documentsOpen by remember { mutableStateOf(false) }


    LaunchedEffect(subjectId) { vm.bind(subjectId, subjectName) }

    // Surface mutation results as a toast.
    LaunchedEffect(state.message) {
        state.message?.let { toast.success(it); vm.consumeMessage() }
    }

    BackHandler(enabled = archiveConfirmOpen) { archiveConfirmOpen = false }
    BackHandler(enabled = documentsOpen && !archiveConfirmOpen) { documentsOpen = false }
    BackHandler(enabled = editOpen && !archiveConfirmOpen && !documentsOpen) { editOpen = false }

    val subject = state.subject
    val archived = subject?.isActive == false
    val year = subject?.academicYear.orEmpty()
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (editOpen || archiveConfirmOpen || documentsOpen) 14.dp else 0.dp,
        animationSpec = rs.tapizlabs.lms.ui.theme.Motion.enterTween(200),
        label = "subjectEditBackdropBlur",
    )

    Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                AppTopBar(
                    onBack = onBack,
                    title = subject?.name.orEmpty().ifBlank { subjectName },
                    // Subtitle shows the academic year (more useful than a static label).
                    subtitle = subject?.academicYear?.ifBlank { null } ?: strings.subjectFallbackLabel,
                    insetTop = true,
                    modifier = Modifier.padding(horizontal = 20.dp),
                )
                }
            },
        ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            // Extra top gap so content sits clearly below the floating header.
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            // While the subject loads, show a skeleton rather than a card full of
            // "—" placeholders.
            if (state.subject == null && state.loading) {
                item { SkeletonList(count = 4) }
                return@LazyColumn
            }

            // Detalji — subject info card + edit / archive actions.
            item { SectionHeader(strings.assistantSubjectDetailsHeader, Icons.Outlined.Tune) }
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
                            if (archived) StatusChip(strings.assistantSubjectStatusArchived, ChipTone.Muted)
                            else StatusChip(strings.subjectStatusActive, ChipTone.Success)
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
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    GlassGhostButton(
                        text = strings.actionEdit,
                        icon = Icons.Outlined.EditNote,
                        onClick = { editOpen = true },
                        modifier = Modifier.weight(1f),
                    )
                    if (archived) {
                        GlassGhostButton(
                            text = strings.assistantActivateAction,
                            icon = Icons.Outlined.Unarchive,
                            onClick = { vm.activate() },
                            enabled = !state.busy,
                            modifier = Modifier.weight(1f),
                        )
                    } else {
                        GlassGhostButton(
                            text = strings.assistantArchiveAction,
                            icon = Icons.Outlined.Archive,
                            onClick = { archiveConfirmOpen = true },
                            enabled = !state.busy,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }

            // Attendance charts — present/absent donut + counts. Only when the
            // analytics stats resolved (gated 'analytics'); otherwise hidden.
            state.stats?.takeIf { it.totalSessions > 0 }?.let { stats ->
                item { SectionHeader(strings.assistantChartsHeader, Icons.Outlined.BarChart) }
                item { AttendanceSummaryCard(stats) }
            }

            // Quick views: students, attendance, scores, forms, analytics.
            item { SectionHeader(strings.assistantViewsHeader, Icons.Outlined.Dashboard) }
            item {
                ViewRow(Icons.Outlined.Group, strings.assistantStudentsLabel, strings.assistantViewStudentsSubtitle, unlocked = true, onClick = { onOpenStudents(year) }, onLocked = {}, count = state.roster.size.takeIf { it > 0 })
            }
            item {
                // Poeni i roster su spojeni — "Prisustvo i QR" i "Studenti" su
                // ulazi; poeni se otvaraju iz Studenti ekrana (dugme "Poeni").
                ViewRow(Icons.Outlined.QrCode2, strings.assistantViewAttendanceTitle, strings.assistantViewAttendanceSubtitle, unlocked = true, onClick = { onOpenAttendance(year) }, onLocked = {})
            }
            // Forme aren't strictly subject-scoped — they live as a shortcut on the
            // assistant home screen, not in the subject menu.
            item {
                ViewRow(Icons.Outlined.BarChart, strings.assistantViewAnalyticsTitle, strings.assistantViewAnalyticsSubtitle, unlocked = analyticsUnlocked, onClick = onOpenAnalytics, onLocked = onAnalyticsLocked)
            }
            item {
                // Read-only browser for the subject's shared documents (gated
                // 'documents'); the badge counts documents newly shared with me.
                ViewRow(
                    Icons.Outlined.Description,
                    strings.assistantDocumentsTitle,
                    strings.assistantViewDocumentsSubtitle,
                    unlocked = !state.documentsLocked,
                    onClick = { vm.markDocumentsSeen(); documentsOpen = true },
                    onLocked = onDocumentsLocked,
                    count = state.unseenDocuments.takeIf { it > 0 },
                )
            }
        }
        }
    }

    DocumentsOverlay(
        visible = documentsOpen,
        mine = state.documents?.mine,
        shared = state.documents?.shared,
        onDismiss = { documentsOpen = false },
        onRenameDocument = vm::renameDocument,
        onDeleteDocument = vm::deleteDocument,
        onRenameFolder = vm::renameFolder,
        onDeleteFolder = vm::deleteFolder,
    )
    EditSubjectSheet(
        visible = editOpen,
        subject = subject,
        busy = state.busy,
        onDismiss = { editOpen = false },
        onSave = { vm.save(it); editOpen = false },
    )
    DestructiveConfirmationOverlay(
        visible = archiveConfirmOpen,
        title = strings.assistantArchiveConfirmTitle,
        message = strings.assistantArchiveConfirmMessage,
        confirmText = strings.assistantArchiveAction,
        onDismiss = { archiveConfirmOpen = false },
        onConfirm = {
            archiveConfirmOpen = false
            vm.archive(onArchived = onBack)
        },
    )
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
    count: Int? = null,
) {
    LockableNavRow(icon = icon, title = title, subtitle = subtitle, unlocked = unlocked, onClick = onClick, onLocked = onLocked, count = count)
}

/** Present/absent attendance donut + counts for the subject, mirroring the student detail chart. */
@Composable
private fun AttendanceSummaryCard(stats: AttendanceStats) {
    val maxPossible = (stats.totalSessions * stats.totalStudents).coerceAtLeast(0)
    val present = stats.totalAttendances.coerceAtLeast(0)
    val absent = (maxPossible - present).coerceAtLeast(0)
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AttendanceDonut(attended = present, missed = absent, caption = strings.chartOccupancyCaption)
            Column(Modifier.padding(start = 18.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                ChartLegendRow(AppColors.mint, strings.attendancePresentPluralLabel, present.toString())
                ChartLegendRow(AppColors.coral, strings.attendanceAbsentPluralLabel, absent.toString())
                ChartLegendRow(AppColors.primary, strings.assistantSessionsLabel, stats.totalSessions.toString())
            }
        }
    }
}
