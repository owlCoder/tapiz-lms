package rs.tapizlabs.lms.ui.assistant.timetable

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.AccessTime
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.MeetingRoom
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeInput
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeRequest
import rs.tapizlabs.lms.data.model.AssistantTimetableEntry
import rs.tapizlabs.lms.data.model.AssistantTimetableRules
import rs.tapizlabs.lms.data.model.StudyProgram
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusStylePageHeaderRow
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.LocalDate

@Composable
fun AssistantTimetableScreen(
    onBack: () -> Unit,
    vm: AssistantTimetableViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val weekDays = listOf(
        strings.monthCalMon,
        strings.monthCalTue,
        strings.monthCalWed,
        strings.monthCalThu,
        strings.monthCalFri,
        strings.monthCalSat,
        strings.monthCalSun,
    )
    val yearOptions = remember {
        val start = LocalDate.now().year - 2
        (0..4).map { year -> AssistantTimetableRules.academicYear(start + year, 9) }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh, modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().systemBarsPadding(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item("header") {
                StatusStylePageHeaderRow(
                    title = strings.assistantTimetableTitle,
                    subtitle = strings.assistantTimetableSubtitle,
                    onBack = onBack,
                )
            }
            item("year") {
                GlassDropdown(
                    options = yearOptions,
                    selected = state.academicYear,
                    onSelect = vm::selectYear,
                    label = { it },
                    placeholder = strings.assistantTimetableYearLabel,
                )
            }
            item("other-schedule") {
                GlassButton(
                    text = strings.assistantTimetableOtherScheduleAction,
                    onClick = vm::openSelection,
                    icon = Icons.Outlined.Tune,
                )
            }
            state.error?.let { item("error") { ErrorBanner(it) } }
            when {
                state.loading -> item("loading") { SkeletonList(count = 4) }
                state.entries.isEmpty() -> item("empty") {
                    EmptyState(strings.assistantTimetableEmptyTitle, strings.assistantTimetableEmptySubtitle, Icons.Outlined.CalendarMonth)
                }
                else -> AssistantTimetableRules.grouped(state.entries).forEach { (day, entries) ->
                    item("day-$day") {
                        Text(
                            AssistantTimetableRules.dayLabel(day, weekDays, strings.assistantTimetableOtherDay),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = AppColors.textPrimary,
                            modifier = Modifier.padding(top = 8.dp),
                        )
                    }
                    items(entries, key = { "entry-${it.id}" }) { entry ->
                        TimetableEntryCard(entry, onClick = { vm.openDetails(entry) })
                    }
                }
            }
            item("requests-title") {
                Text(
                    strings.assistantTimetableRequestsTitle,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = AppColors.textPrimary,
                    modifier = Modifier.padding(top = 14.dp),
                )
            }
            if (state.requests.isEmpty() && !state.loading) {
                item("requests-empty") { Text(strings.assistantTimetableNoRequests, color = AppColors.textMuted) }
            } else {
                items(state.requests, key = { "request-${it.id}" }) { TimetableRequestRow(it) }
            }
        }
    }

    TimetableDetailsSheet(
        entry = state.selectedEntry?.takeUnless { state.requestOpen },
        onDismiss = vm::closeDetails,
        onRequest = vm::openRequest,
    )
    TimetableChangeRequestSheet(
        visible = state.requestOpen,
        entry = state.selectedEntry,
        busy = state.busy,
        error = state.error,
        onDismiss = vm::closeRequest,
        onSubmit = vm::submit,
    )
    TimetableSelectionSheet(
        visible = state.selectionOpen,
        programs = state.programs,
        selectedProgramId = state.selectedProgramId,
        semester = state.semester,
        academicYear = state.academicYear,
        yearOptions = yearOptions,
        loading = state.selectionLoading,
        error = state.error,
        onDismiss = vm::closeSelection,
        onProgram = vm::selectProgram,
        onSemester = vm::selectSemester,
        onYear = vm::selectYear,
        onApply = vm::applySelection,
        onCurrent = vm::showCurrentSchedule,
    )
}

@Composable
private fun TimetableSelectionSheet(
    visible: Boolean,
    programs: List<StudyProgram>,
    selectedProgramId: Int?,
    semester: Int,
    academicYear: String,
    yearOptions: List<String>,
    loading: Boolean,
    error: String?,
    onDismiss: () -> Unit,
    onProgram: (StudyProgram) -> Unit,
    onSemester: (Int) -> Unit,
    onYear: (String) -> Unit,
    onApply: () -> Unit,
    onCurrent: () -> Unit,
) {
    val strings = LocalStrings.current
    val selectedProgram = programs.firstOrNull { it.id == selectedProgramId }
    SheetOverlay(
        visible = visible,
        title = strings.assistantTimetableSelectionTitle,
        onDismiss = onDismiss,
        heightFraction = 0.86f,
        icon = Icons.Outlined.Tune,
    ) {
        LazyColumn(
            contentPadding = PaddingValues(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (loading) item("selection-loading") { SkeletonList(count = 2) }
            if (programs.isNotEmpty()) {
                item("program") {
                    GlassDropdown(
                        options = programs,
                        selected = selectedProgram,
                        onSelect = onProgram,
                        label = { it.fullName?.takeIf(String::isNotBlank) ?: it.name },
                        placeholder = strings.assistantTimetableProgramLabel,
                    )
                }
                item("semester-label") {
                    Text(strings.assistantTimetableSemesterLabel, color = AppColors.textMuted, style = MaterialTheme.typography.labelMedium)
                }
                item("semester") {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(AppColors.card)
                            .border(1.dp, AppColors.strokeStrong, RoundedCornerShape(12.dp))
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(3.dp),
                    ) {
                        (1..8).forEach { value ->
                            val active = value == semester
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(if (active) AppColors.accentSoft else AppColors.card)
                                    .border(1.dp, if (active) AppColors.primary.copy(alpha = 0.45f) else AppColors.card, RoundedCornerShape(8.dp))
                                    .clickableNoRipple { onSemester(value) }
                                    .padding(vertical = 10.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    value.toString(),
                                    color = if (active) AppColors.primary else AppColors.textSecondary,
                                    fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                                )
                            }
                        }
                    }
                }
                item("year") {
                    GlassDropdown(
                        options = yearOptions,
                        selected = academicYear,
                        onSelect = onYear,
                        label = { it },
                        placeholder = strings.assistantTimetableYearLabel,
                    )
                }
                item("apply") {
                    GlassButton(
                        text = strings.assistantTimetableApplySelection,
                        onClick = onApply,
                        enabled = selectedProgram != null,
                        icon = Icons.Outlined.CalendarMonth,
                    )
                }
            }
            if (error != null) item("selection-error") { ErrorBanner(error) }
            item("current") {
                GlassButton(
                    text = strings.assistantTimetableCurrentScheduleAction,
                    onClick = onCurrent,
                    icon = Icons.Outlined.CalendarMonth,
                )
            }
        }
    }
}

@Composable
private fun TimetableEntryCard(entry: AssistantTimetableEntry, onClick: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.AccessTime, null, tint = AppColors.primary, modifier = Modifier.size(20.dp))
                Spacer(Modifier.size(8.dp))
                Text("${entry.startTime} – ${entry.endTime}", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            }
            Text(entry.subjectName.ifBlank { "#${entry.subjectId}" }, style = MaterialTheme.typography.bodyLarge, color = AppColors.textPrimary)
            Text(entry.sessionType, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            val metadata = listOfNotNull(
                entry.roomName?.takeIf { it.isNotBlank() }?.let { "${strings.assistantTimetableRoomLabel}: $it" },
                entry.groupLabel.takeIf { it.isNotBlank() }?.let { "${strings.assistantTimetableGroupLabel}: $it" },
                entry.parityWeek.takeIf { it.isNotBlank() }?.let { "${strings.assistantTimetableParityLabel}: $it" },
            )
            if (metadata.isNotEmpty()) Text(metadata.joinToString(" · "), color = AppColors.textSecondary, style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun TimetableDetailsSheet(entry: AssistantTimetableEntry?, onDismiss: () -> Unit, onRequest: () -> Unit) {
    val strings = LocalStrings.current
    SheetOverlay(visible = entry != null, title = strings.assistantTimetableDetailsTitle, onDismiss = onDismiss, heightFraction = 0.62f) {
        entry?.let {
            Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(it.subjectName.ifBlank { "#${it.subjectId}" }, style = MaterialTheme.typography.headlineSmall, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                Text("${it.startTime} – ${it.endTime} · ${it.sessionType}", color = AppColors.textSecondary)
                DetailLine(Icons.Outlined.MeetingRoom, strings.assistantTimetableRoomLabel, it.roomName ?: "—")
                DetailLine(Icons.Outlined.Groups, strings.assistantTimetableGroupLabel, it.groupLabel.ifBlank { "—" })
                DetailLine(Icons.Outlined.CalendarMonth, strings.assistantTimetableParityLabel, it.parityWeek.ifBlank { "—" })
                if (it.instructorNames.isNotEmpty()) DetailLine(Icons.Outlined.Groups, strings.assistantTimetableInstructorsLabel, it.instructorNames.joinToString(", "))
                if (it.note.isNotBlank()) Text(it.note, color = AppColors.textSecondary)
                Spacer(Modifier.height(4.dp))
                GlassButton(strings.assistantTimetableRequestAction, onClick = onRequest, icon = Icons.AutoMirrored.Outlined.Send)
            }
        }
    }
}

@Composable
private fun DetailLine(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, value: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(icon, null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(8.dp))
        Text("$label: ", color = AppColors.textMuted)
        Text(value, color = AppColors.textPrimary)
    }
}

@Composable
private fun TimetableRequestRow(request: AssistantTimetableChangeRequest) {
    val strings = LocalStrings.current
    val status = when (request.status) {
        "approved" -> strings.assistantTimetableApproved
        "rejected" -> strings.assistantTimetableRejected
        else -> strings.assistantTimetablePending
    }
    GlassCard(Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(request.changeType, style = MaterialTheme.typography.bodyLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                if (request.reason.isNotBlank()) Text(request.reason, color = AppColors.textMuted, maxLines = 2)
            }
            Text(status, color = if (request.status == "rejected") AppColors.coral else AppColors.primary, fontWeight = FontWeight.SemiBold)
        }
        if (request.decisionNote.isNotBlank()) Text(request.decisionNote, color = AppColors.textSecondary, modifier = Modifier.padding(top = 6.dp))
    }
}

@Composable
private fun TimetableChangeRequestSheet(
    visible: Boolean,
    entry: AssistantTimetableEntry?,
    busy: Boolean,
    error: String?,
    onDismiss: () -> Unit,
    onSubmit: (AssistantTimetableChangeInput) -> Unit,
) {
    val strings = LocalStrings.current
    var type by remember(entry?.id) { mutableStateOf(AssistantTimetableChangeTypes.TIME) }
    var reason by remember(entry?.id) { mutableStateOf("") }
    var start by remember(entry?.id) { mutableStateOf(entry?.startTime.orEmpty()) }
    var end by remember(entry?.id) { mutableStateOf(entry?.endTime.orEmpty()) }
    var roomId by remember(entry?.id) { mutableStateOf("") }
    val types = listOf(AssistantTimetableChangeTypes.TIME, AssistantTimetableChangeTypes.ROOM, AssistantTimetableChangeTypes.CANCEL, AssistantTimetableChangeTypes.OTHER)
    val typeLabel: (String) -> String = { value ->
        when (value) {
            AssistantTimetableChangeTypes.TIME -> strings.assistantTimetableChangeTime
            AssistantTimetableChangeTypes.ROOM -> strings.assistantTimetableChangeRoom
            AssistantTimetableChangeTypes.CANCEL -> strings.assistantTimetableCancelEntry
            else -> strings.assistantTimetableOtherChange
        }
    }
    val timeRequired = type == AssistantTimetableChangeTypes.TIME
    val timeValid = !timeRequired || AssistantTimetableRules.isValidTimeRange(start, end)
    val canSubmit = entry != null && reason.isNotBlank() && timeValid && !busy

    SheetOverlay(visible = visible && entry != null, title = strings.assistantTimetableRequestAction, onDismiss = onDismiss, heightFraction = 0.92f) {
        LazyColumn(contentPadding = PaddingValues(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item { Text(entry?.subjectName.orEmpty(), color = AppColors.textSecondary) }
            item {
                GlassDropdown(types, type, { type = it }, typeLabel, strings.assistantTimetableRequestTypeLabel)
            }
            if (timeRequired) {
                item { GlassTextField(start, { start = it }, strings.assistantTimetableStartLabel, keyboardType = KeyboardType.Text) }
                item { GlassTextField(end, { end = it }, strings.assistantTimetableEndLabel, keyboardType = KeyboardType.Text) }
                if (!timeValid) item { Text(strings.assistantTimetableTimeError, color = AppColors.coral) }
            }
            if (type == AssistantTimetableChangeTypes.ROOM) {
                item { GlassTextField(roomId, { roomId = it.filter(Char::isDigit) }, strings.assistantTimetableRoomLabel, keyboardType = KeyboardType.Number) }
            }
            item { GlassTextField(reason, { reason = it }, strings.assistantTimetableRequestReasonLabel, singleLine = false) }
            if (reason.isBlank() && !busy) item { Text(strings.assistantTimetableReasonError, color = AppColors.coral) }
            if (error != null) item { ErrorBanner(error) }
            item {
                GlassButton(
                    text = strings.assistantTimetableSubmit,
                    onClick = { entry?.let { onSubmit(AssistantTimetableChangeInput(it.id, type, reason.trim(), roomId.toIntOrNull(), proposedStartTime = start.takeIf { timeRequired }, proposedEndTime = end.takeIf { timeRequired })) } },
                    enabled = canSubmit,
                    loading = busy,
                    icon = Icons.AutoMirrored.Outlined.Send,
                )
            }
        }
    }
}
