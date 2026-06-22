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
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.PersonRemove
import androidx.compose.material.icons.outlined.PersonSearch
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.AvailableStudent
import rs.tapizlms.app.data.model.StudentRef
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.SegmentTab
import rs.tapizlms.app.ui.components.SegmentedTabs
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.theme.AppColors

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
    val toast = LocalToast.current
    var tab by remember { mutableIntStateOf(0) }
    var detail by remember { mutableStateOf<StudentRef?>(null) }

    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    BackHandler(enabled = detail != null) { detail = null }
    BackHandler(enabled = state.openSheet != null) { vm.closeSheet() }
    BackHandler(enabled = state.scoresOpen) { vm.closeScores() }

    val enrolled = state.filteredEnrolled()

    // Frosted backdrop while the Poeni overlay is open.
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (state.scoresOpen) 14.dp else 0.dp,
        animationSpec = rs.tapizlms.app.ui.theme.Motion.enterTween(200),
        label = "studentsBackdropBlur",
    )

    Box(Modifier.fillMaxSize()) {
      Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 120.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            item {
                SegmentedTabs(
                    tabs = listOf(
                        SegmentTab("Upisani", Icons.Outlined.Group, state.enrolled.size),
                        SegmentTab("Dostupni", Icons.Outlined.PersonSearch, state.availableTotal),
                    ),
                    selectedIndex = tab,
                    onSelect = { tab = it },
                )
            }

            if (tab == 0) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        InlineSearchField(
                            value = state.enrolledQuery,
                            onValueChange = vm::setEnrolledQuery,
                            placeholder = "Pretraži upisane (ime ili indeks)",
                            modifier = Modifier.weight(1f),
                        )
                        Spacer(Modifier.size(10.dp))
                        // "Poeni" — opens the scores overlay (merged from the old route).
                        Box(
                            modifier = Modifier
                                .height(48.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(AppColors.accentSoft)
                                .clickableNoRipple { vm.openScores() }
                                .padding(horizontal = 14.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.AutoMirrored.Outlined.Grading, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.size(6.dp))
                                Text("Poeni", color = AppColors.primary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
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
                        EmptyState("Nema upisanih", "Upiši studente sa kartice „Dostupni\".", icon = Icons.Outlined.Group)
                    }
                    enrolled.isEmpty() -> item {
                        EmptyState("Nema rezultata", "Nijedan upisani student ne odgovara pretrazi.", icon = Icons.Outlined.Group)
                    }
                    else -> items(enrolled, key = { it.student.id }) { e ->
                        StudentRow(
                            student = e.student,
                            actionIcon = Icons.Outlined.PersonRemove,
                            actionTint = AppColors.coral,
                            busy = state.busy,
                            onAction = { vm.unenroll(e.student.id) },
                            onOpen = { detail = e.student },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }
            } else {
                item {
                    InlineSearchField(
                        value = state.availableQuery,
                        onValueChange = vm::setAvailableQuery,
                        placeholder = "Pretraži dostupne (ime ili indeks)",
                    )
                }
                when {
                    state.availableLoading -> item { SkeletonList(count = 5) }
                    state.available.isEmpty() -> item {
                        EmptyState("Nema dostupnih", "Svi studenti su upisani ili nema rezultata pretrage.", icon = Icons.Outlined.PersonSearch)
                    }
                    else -> items(state.available, key = { it.id }) { a ->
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
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter))
        AppTopBar(onBack = onBack, title = subjectName, subtitle = academicYear.ifBlank { "Studenti" }, insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
      }

      // Poeni overlay (blurred backdrop above) — sheets list → sheet detail.
      ScoresOverlay(
          visible = state.scoresOpen,
          loading = state.scoresLoading,
          sheets = state.scoreSheets,
          openSheet = state.openSheet,
          sheetLoading = state.sheetLoading,
          query = state.scoresQuery,
          onQuery = vm::setScoresQuery,
          onOpenSheet = vm::openSheet,
          onBackToList = vm::closeSheet,
          onDismiss = vm::closeScores,
      )
    }

    StudentDetailSheet(student = detail, onDismiss = { detail = null })
}

/** Sticky enrollment-year filter chips: "Sve godine" + one chip per year. */
@Composable
private fun YearFilterChips(years: List<Int>, selected: Int?, onSelect: (Int?) -> Unit) {
    androidx.compose.foundation.lazy.LazyRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        item { FilterChip("Sve godine", active = selected == null, onClick = { onSelect(null) }) }
        items(years) { y -> FilterChip(y.toString(), active = selected == y, onClick = { onSelect(y) }) }
    }
}

@Composable
private fun FilterChip(label: String, active: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(if (active) AppColors.primary else AppColors.cardSubtle)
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
    SheetOverlay(visible = student != null, title = "Student", onDismiss = onDismiss, heightFraction = null) {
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
                    DetailRow("Indeks", student.indexNumber.takeIf { it > 0 }?.toString() ?: "—")
                    DetailRow("Smer", student.smer.ifBlank { "—" })
                    DetailRow("Godina upisa", student.enrollmentYear.takeIf { it > 0 }?.toString() ?: "—")
                    DetailRow("Grupa", student.grupa?.toString() ?: "—")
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
