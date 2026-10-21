package rs.tapizlabs.lms.ui.learning

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.testTag
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.ExamTerm
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun LearningScreen(mode: String, onBack: () -> Unit, subjectId: Int? = null) {
    LearningPanel(mode, subjectId, onBack)
}

/** A bounded list also works inside a subject tab; each mode/subject gets its own state. */
@Composable
fun LearningPanel(
    mode: String, subjectId: Int?, onBack: (() -> Unit)? = null,
    vm: LearningViewModel = hiltViewModel(key = "learning:$mode:$subjectId"),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val copy = s.learning
    val uri = androidx.compose.ui.platform.LocalUriHandler.current
    val title = when (mode) {
        "academic-calendar" -> copy.calendar
        "flashcards" -> copy.flashcards
        "syllabus" -> copy.syllabus
        "team" -> copy.team
        "transcript" -> copy.transcript
        else -> copy.exams
    }
    val hint = when (mode) {
        "academic-calendar" -> copy.calendarHint
        "flashcards" -> copy.cardsHint
        "syllabus" -> copy.syllabusHint
        "team" -> copy.teamHint
        "transcript" -> copy.transcriptHint
        else -> copy.examsHint
    }
    val icon = when (mode) {
        "flashcards" -> Icons.Outlined.Style
        "team" -> Icons.Outlined.Groups
        "syllabus" -> Icons.AutoMirrored.Outlined.MenuBook
        "transcript" -> Icons.Outlined.Description
        else -> Icons.Outlined.Event
    }
    LaunchedEffect(mode, subjectId) { vm.load(mode, subjectId ?: vm.state.value.subjectId) }
    var creating by rememberSaveable { mutableStateOf(false) }
    var pendingExam by remember { mutableStateOf<ExamTerm?>(null) }
    var name by rememberSaveable { mutableStateOf("") }
    var seenMutation by rememberSaveable { mutableIntStateOf(state.mutationDone) }
    LaunchedEffect(state.mutationDone) { if (state.mutationDone > seenMutation) creating = false; seenMutation = state.mutationDone }
    val listModifier = if (onBack != null) Modifier.fillMaxSize().systemBarsPadding() else Modifier.fillMaxWidth().heightIn(max = 640.dp)
    Box(Modifier.fillMaxWidth()) {
        LazyColumn(
            modifier = listModifier,
            contentPadding = PaddingValues(horizontal = if (onBack != null) 20.dp else 0.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            if (onBack != null) item("header") {
                StatusStylePageHeaderRow(title = title, subtitle = hint, onBack = onBack)
            }
            state.error?.let { message -> item("error") {
                ErrorBanner(message)
                GlassGhostButton(s.actionRetry, { vm.load(mode) }, icon = Icons.Outlined.Refresh)
            } }
            if (state.loading) item("loading") { SkeletonList(3) }
            else {
                if (subjectId == null && mode !in setOf("transcript", "academic-calendar") && state.subjects.isNotEmpty()) item("picker") {
                    GlassDropdown(state.subjects, state.subjects.firstOrNull { it.id == state.subjectId },
                        { vm.load(mode, it.id) }, { it.name }, s.navSubjectsTitle, modifier = Modifier.testTag("learning-subject-picker"))
                }
                when (mode) {
                    "academic-calendar" -> {
                        if (state.calendar.isEmpty()) item { EmptyState(copy.noCalendar, copy.calendarHint, icon) }
                        items(state.calendar, key = { "${it.blackout}:${it.id}" }) { event -> GlassCard {
                            Text(event.name, color = AppColors.textPrimary, style = MaterialTheme.typography.titleMedium)
                            Text("${DateFormat.date(event.startsAt)} – ${DateFormat.date(event.endsAt)}", color = AppColors.textSecondary)
                        } }
                    }
                    "exams" -> {
                        val terms = state.exams.filter { it.subjectId == state.subjectId }
                        if (terms.isEmpty()) item { EmptyState(copy.noExams, copy.examsHint, icon) }
                        items(terms, key = { "exam:${it.id}" }) { term -> ExamCard(term, state.busy) { pendingExam = it } }
                    }
                    "flashcards" -> {
                        if (state.subjectId != null) item("new") { GlassButton(copy.createSet, { name = ""; creating = true }, icon = Icons.Outlined.Add) }
                        item("personal") { SectionHeader(copy.personal, icon) }
                        val personal = state.personal.filter { it.subjectId == state.subjectId }
                        if (personal.isEmpty()) item { EmptyState(copy.noCards, copy.cardsHint, icon) }
                        items(personal, key = { "set:${it.id}" }) { set ->
                            GlassCard(Modifier.fillMaxWidth().clickableNoRipple { vm.open(set, false) }) {
                                Text(set.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                                Text(copy.cardCount(set.cardCount), color = AppColors.textMuted)
                            }
                        }
                        item("published") { SectionHeader(copy.published, icon) }
                        if (state.published.isEmpty()) item { EmptyState(copy.noCards, icon = icon) }
                        items(state.published, key = { "published:${it.id}" }) { set ->
                            GlassCard(Modifier.fillMaxWidth().clickableNoRipple { vm.open(set, true) }) {
                                Text(set.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                                Text(copy.cardCount(set.cardCount), color = AppColors.textMuted)
                            }
                        }
                    }
                    "syllabus" -> {
                        if (state.weeks.isEmpty()) item { EmptyState(copy.noSyllabus, copy.syllabusHint, icon) }
                        items(state.weeks.sortedBy { it.weekNumber }, key = { "week:${it.id}" }) { week -> GlassCard {
                            Text("${week.weekNumber}. ${week.title}", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                            if (week.description.isNotBlank()) HtmlText(week.description)
                        } }
                    }
                    "team" -> {
                        val team = state.team
                        if (team == null) item { EmptyState(copy.noTeam, copy.teamHint, icon) }
                        else {
                            item { SectionHeader(team.name, icon) }
                            items(team.members, key = { "member:${it.studentId}" }) { member -> GlassCard {
                                Text("${member.firstName} ${member.lastName}", color = AppColors.textPrimary)
                            } }
                        }
                    }
                    "transcript" -> {
                        item("pdf-web") { GlassGhostButton(s.webEditors.transcriptPdf, { uri.openUri("${rs.tapizlabs.lms.BuildConfig.WEB_BASE_URL}/dashboard/transcript") }, icon = Icons.Outlined.OpenInNew) }
                        if (state.subjects.isEmpty()) item { EmptyState(s.subjectsEmptyEnrolledTitle, s.subjectsEmptyEnrolledSubtitle, icon) }
                        items(state.subjects, key = { "subject:${it.id}" }) { subject -> GlassCard {
                            Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                            Text(subject.code, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
                            val att = state.attendance.firstOrNull { it.subjectId == subject.id }
                            Text("${s.navAttendanceTitle}: ${att?.attendedAllTime ?: 0} / ${att?.totalSessionsAllTime ?: 0}", color = AppColors.textSecondary)
                            Text("${copy.sheets}: ${state.sheetCounts[subject.id] ?: 0}", color = AppColors.textSecondary)
                            Text("${copy.registered}: ${state.exams.count { it.subjectId == subject.id && it.isRegistered }}", color = AppColors.textSecondary)
                        } }
                    }
                }
                item { Spacer(Modifier.height(24.dp)) }
            }
        }
        ConfirmActionOverlay(pendingExam != null, pendingExam?.name ?: copy.exams, DateFormat.dateTime(pendingExam?.examAt),
            if (pendingExam?.isRegistered == true) copy.unregister else copy.register,
            loading = state.busy, onConfirm = { val term = pendingExam; pendingExam = null; term?.let { vm.exam(it) } }, onDismiss = { pendingExam = null })
        ConfirmActionOverlay(state.conflict != null, copy.exams, copy.conflict, copy.confirmConflict,
            loading = state.busy, onConfirm = { state.conflict?.let { vm.exam(it, true) } }, onDismiss = vm::dismissConflict)
        SheetOverlay(creating, copy.createSet, onDismiss = { if (!state.busy) creating = false }) {
            Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                GlassTextField(name, { name = it }, label = copy.setName)
                state.error?.let { ErrorBanner(it) }
                GlassButton(s.actionSave, { vm.createSet(name) }, enabled = name.isNotBlank() && name.length <= 200 && !state.busy, loading = state.busy)
            }
        }
        FlashcardOverlay(state, vm)
    }
}

@Composable
private fun ExamCard(term: ExamTerm, busy: Boolean, onToggle: (ExamTerm) -> Unit) {
    val s = LocalStrings.current
    val copy = s.learning
    val closed = term.registrationDeadline?.let { !DateFormat.isFuture(it) } == true
    val full = term.maxSeats?.let { term.registeredCount >= it } == true
    GlassCard {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(term.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
            Text(DateFormat.dateTime(term.examAt), color = AppColors.textSecondary)
            if (term.location.isNotBlank()) Text(term.location, color = AppColors.textSecondary)
            if (term.notes.isNotBlank()) Text(term.notes, color = AppColors.textSecondary)
            term.assignedSlotAt?.let { Text(DateFormat.dateTime(it), color = AppColors.textSecondary) }
            term.maxSeats?.let { Text("${copy.seats}: ${term.registeredCount}/$it", color = AppColors.textMuted) }
            if (closed) Text(copy.closed, color = AppColors.textMuted)
            else if (full && !term.isRegistered) Text(copy.full, color = AppColors.textMuted)
            if (term.isRegistered) Text(copy.registered, color = AppColors.mint)
            GlassButton(if (term.isRegistered) copy.unregister else copy.register, { onToggle(term) },
                enabled = !busy && !closed && (!full || term.isRegistered), icon = Icons.Outlined.EventAvailable)
        }
    }
}
