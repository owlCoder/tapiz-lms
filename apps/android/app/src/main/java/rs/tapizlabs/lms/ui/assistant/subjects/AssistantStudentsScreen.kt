package rs.tapizlabs.lms.ui.assistant.subjects

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Grading
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Person
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.PersonRemove
import androidx.compose.material.icons.outlined.PersonSearch
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.AvailableStudent
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.InlineSearchField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Roster management for a subject: two tabs — "Upisani" (enrolled, filterable) and
 * "Dostupni" (available, debounced server search) — each with an enroll/unenroll
 * action and a tap-to-open student-detail sheet. Mirrors the web enrollment page.
 * (Student-profile editing is a faculty-manager/admin action, not exposed to
 * assistants, so this is view + enroll/unenroll only.)
 */
@Composable
fun AssistantStudentsScreen(
    subjectId: Int,
    subjectName: String,
    academicYear: String = "",
    onBack: () -> Unit,
    vm: AssistantStudentsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val toast = LocalToast.current
    var tab by remember { mutableIntStateOf(0) }
    var detail by remember { mutableStateOf<StudentRef?>(null) }
    var pendingUnenroll by remember { mutableStateOf<StudentRef?>(null) }
    val headerHazeState = remember { HazeState() }


    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    BackHandler(enabled = pendingUnenroll != null) { pendingUnenroll = null }
    BackHandler(enabled = detail != null && pendingUnenroll == null) { detail = null }
    BackHandler(enabled = state.scoresStudent != null) { vm.closeStudentScores() }

    val enrolled = state.filteredEnrolled()

    // Frosted backdrop while either student overlay is open.
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (state.scoresStudent != null || detail != null || pendingUnenroll != null) 14.dp else 0.dp,
        animationSpec = rs.tapizlabs.lms.ui.theme.Motion.enterTween(200),
        label = "studentsBackdropBlur",
    )

    Box(Modifier.fillMaxSize()) {
      Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                AppTopBar(onBack = onBack, title = subjectName, subtitle = academicYear.ifBlank { strings.assistantStudentsLabel }, insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
                }
            },
        ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            item {
                SegmentedTabs(
                    tabs = listOf(
                        SegmentTab(strings.assistantStudentsTabEnrolled, Icons.Outlined.Group, state.enrolled.size),
                        SegmentTab(strings.assistantStudentsTabAvailable, Icons.Outlined.PersonSearch, state.availableTotal),
                    ),
                    selectedIndex = tab,
                    onSelect = { tab = it },
                )
            }

            if (tab == 0) {
                item {
                    InlineSearchField(
                        value = state.enrolledQuery,
                        onValueChange = vm::setEnrolledQuery,
                        placeholder = strings.assistantSearchEnrolledPlaceholder,
                    )
                }
                // Sticky year-filter chips (only when more than one year is present).
                val years = state.enrollmentYears()
                if (years.size > 1) {
                    item {
                        YearFilterChips(years = years, selected = state.yearFilter, onSelect = vm::setYearFilter)
                    }
                }
                when {
                    state.loading -> item { SkeletonList(count = 5) }
                    state.enrolled.isEmpty() -> item {
                        EmptyState(strings.assistantNoEnrolledTitle, strings.assistantNoEnrolledSubtitle, icon = Icons.Outlined.Group)
                    }
                    enrolled.isEmpty() -> item {
                        EmptyState(strings.searchNoResultsTitle, strings.assistantNoResultsEnrolledSubtitle, icon = Icons.Outlined.Group)
                    }
                    else -> items(enrolled, key = { it.student.id }) { e ->
                        StudentRow(
                            student = e.student,
                            actionIcon = Icons.Outlined.PersonRemove,
                            actionTint = AppColors.coral,
                            busy = state.busy,
                            onAction = { pendingUnenroll = e.student },
                            onOpen = { detail = e.student },
                            // Poeni icon → per-student points overlay.
                            onScores = { vm.openStudentScores(e.student) },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }
            } else {
                item {
                    InlineSearchField(
                        value = state.availableQuery,
                        onValueChange = vm::setAvailableQuery,
                        placeholder = strings.assistantSearchAvailablePlaceholder,
                    )
                }
                when {
                    state.availableLoading -> item { SkeletonList(count = 5) }
                    state.available.isEmpty() -> item {
                        EmptyState(strings.assistantNoAvailableTitle, strings.assistantNoAvailableSubtitle, icon = Icons.Outlined.PersonSearch)
                    }
                    else -> {
                        items(state.available, key = { it.id }) { a ->
                            StudentRow(
                                student = a.toRef(),
                                email = a.email.ifBlank { null },
                                actionIcon = Icons.Outlined.PersonAdd,
                                actionTint = AppColors.primary,
                                busy = state.busy,
                                onAction = { vm.enroll(a.id) },
                                onOpen = { detail = a.toRef(a.email) },
                                modifier = Modifier.animateItem(),
                            )
                        }
                        item {
                            AnimatedVisibility(
                                visible = state.availableHasMore,
                                enter = fadeIn(tween(180)),
                                exit = fadeOut(tween(120)),
                            ) {
                                LoadMoreButton(loading = state.availableLoadingMore, onClick = vm::loadMoreAvailable)
                            }
                        }
                    }
                }
            }
        }
        }
      }

      // Per-student Poeni overlay (blurred backdrop above).
      StudentScoresOverlay(
          student = state.scoresStudent,
          loading = state.scoresLoading,
          scores = state.studentScores,
          savingSheetId = state.scoresSavingSheetId,
          error = state.scoresError,
          onSave = vm::saveStudentScores,
          onDismiss = vm::closeStudentScores,
      )
      StudentDetailSheet(student = detail, onDismiss = { detail = null })
      DestructiveConfirmationOverlay(
          visible = pendingUnenroll != null,
          title = strings.assistantUnenrollConfirmTitle,
          message = pendingUnenroll?.let { strings.assistantUnenrollConfirmMessageFormat(it.fullName) }.orEmpty(),
          confirmText = strings.assistantUnenrollAction,
          onDismiss = { pendingUnenroll = null },
          onConfirm = {
              pendingUnenroll?.let { vm.unenroll(it.id) }
              pendingUnenroll = null
          },
      )
    }
}

/** Sticky enrollment-year filter chips: "Sve godine" + one chip per year. */
@Composable
private fun YearFilterChips(years: List<Int>, selected: Int?, onSelect: (Int?) -> Unit) {
    androidx.compose.foundation.lazy.LazyRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        item { FilterChip(LocalStrings.current.assistantAllYearsChip, active = selected == null, onClick = { onSelect(null) }) }
        items(years, key = { it }) { y -> FilterChip(y.toString(), active = selected == y, onClick = { onSelect(y) }) }
    }
}

@Composable
private fun FilterChip(label: String, active: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            // Inactive chips sit on a solid (white on light) surface with a
            // hairline border so they don't blend into the canvas.
            .background(if (active) AppColors.primary else AppColors.cardSubtle)
            .then(if (active) Modifier else Modifier.border(1.dp, AppColors.stroke, RoundedCornerShape(50)))
            .clickableNoRipple(onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            color = if (active) AppColors.onPrimary else AppColors.textSecondary,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

private fun AvailableStudent.toRef(email: String? = null) = StudentRef(
    id = id, firstName = firstName, lastName = lastName, indexNumber = indexNumber,
    smer = smer, enrollmentYear = enrollmentYear, grupa = grupa,
)

@Composable
private fun StudentRow(
    student: StudentRef,
    email: String? = null,
    actionIcon: androidx.compose.ui.graphics.vector.ImageVector,
    actionTint: androidx.compose.ui.graphics.Color,
    busy: Boolean,
    onAction: () -> Unit,
    onOpen: () -> Unit,
    onScores: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val initials = student.fullName.split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("").ifBlank { "?" }
    GlassCard(modifier.fillMaxWidth(), onClick = onOpen) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            // Initial avatar — left of the identity, vertically centered. Square
            // (same radius as the action button beside it), not a circle.
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    initials,
                    style = MaterialTheme.typography.titleSmall,
                    color = AppColors.primary,
                    fontWeight = FontWeight.Bold,
                )
            }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(student.fullName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1, fontWeight = FontWeight.SemiBold)
                Text(
                    student.indexLabel ?: "—",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.primary,
                    fontWeight = FontWeight.Medium,
                    maxLines = 1,
                )
            }
            // Poeni — opens this student's points overlay directly (enrolled only).
            if (onScores != null) {
                Spacer(Modifier.size(10.dp))
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(AppColors.accentSoft)
                        .clickableNoRipple { onScores() },
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.AutoMirrored.Outlined.Grading, contentDescription = LocalStrings.current.assistantStudentScoresDescription, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            }
            Spacer(Modifier.size(10.dp))
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(actionTint.copy(alpha = 0.12f))
                    .clickableNoRipple { if (!busy) onAction() },
                contentAlignment = Alignment.Center,
            ) { Icon(actionIcon, contentDescription = null, tint = actionTint, modifier = Modifier.size(20.dp)) }
        }
    }
}

/** Read-only student detail sheet (blurred backdrop via SheetOverlay). */
@Composable
private fun StudentDetailSheet(student: StudentRef?, onDismiss: () -> Unit) {
    val strings = LocalStrings.current
    SheetOverlay(visible = student != null, title = strings.studentDetailSheetTitle, onDismiss = onDismiss, heightFraction = null, icon = Icons.Outlined.Person) {
        if (student == null) return@SheetOverlay
        val initials = student.fullName.split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("").ifBlank { "?" }
        Column(
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(
                modifier = Modifier.size(82.dp).clip(CircleShape).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    modifier = Modifier.size(70.dp).clip(CircleShape).background(AppColors.primary),
                    contentAlignment = Alignment.Center,
                ) { Text(initials, style = MaterialTheme.typography.titleLarge, color = AppColors.onPrimary, fontWeight = FontWeight.Bold) }
            }
            Spacer(Modifier.height(12.dp))
            Text(student.fullName, style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
            Spacer(Modifier.height(16.dp))
            GlassCard(Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    DetailRow(strings.assistantStudentIndexLabel, student.indexNumber.takeIf { it > 0 }?.toString() ?: "—")
                    DetailRow(strings.studyProgramLabel, student.smer.ifBlank { "—" })
                    DetailRow(strings.enrollmentYearLabel, student.enrollmentYear.takeIf { it > 0 }?.toString() ?: "—")
                    DetailRow(strings.profileGroupLabel, student.grupa?.toString() ?: "—")
                }
            }
        }
    }
}

@Composable
private fun DetailRow(label: String, value: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, modifier = Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun LoadMoreButton(loading: Boolean, onClick: () -> Unit) {
    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
        TextButton(onClick = { if (!loading) onClick() }) {
            if (loading) {
                CircularProgressIndicator(
                    color = AppColors.primary,
                    strokeWidth = 2.dp,
                    modifier = Modifier.size(16.dp),
                )
            } else {
                Icon(Icons.Outlined.ExpandMore, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
            }
            Spacer(Modifier.size(6.dp))
            val strings = LocalStrings.current
            Text(
                if (loading) strings.notificationsLoadingMoreLabel else strings.notificationsLoadMoreAction,
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.primary,
            )
        }
    }
}
