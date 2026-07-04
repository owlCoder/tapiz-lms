package rs.tapizlabs.lms.ui.assistant.forms

import androidx.compose.foundation.background
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.Notes
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Title
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.runtime.toMutableStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.FormDetail
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.FormInput
import rs.tapizlabs.lms.data.repository.QuestionInput
import rs.tapizlabs.lms.ui.components.CircleIconButton
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.SkeletonLines
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId

/** Question types the mobile builder offers — mirrors the web FormQuestionCard set. */
private data class QuestionType(val value: String, val label: String)

private fun questionTypes(strings: Strings) = listOf(
    QuestionType("text", strings.assistantFormTypeText),
    QuestionType("textarea", strings.assistantFormTypeTextarea),
    QuestionType("number", strings.assistantFormTypeNumber),
    QuestionType("select", strings.assistantFormTypeSelect),
)

private fun typeHasOptions(type: String) = type == "select"

/** Editable in-memory question while authoring. */
private class QuestionDraft(
    val id: Int?,
    label: String,
    type: String,
    required: Boolean,
    options: List<String>,
) {
    var label by mutableStateOf(label)
    var type by mutableStateOf(type)
    var required by mutableStateOf(required)
    val options: SnapshotStateList<String> = options.toMutableStateList()
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FormBuilderSheet(
    visible: Boolean,
    editing: FormDetail?,
    loadingDetail: Boolean,
    subjects: List<Subject>,
    busy: Boolean,
    error: String?,
    onDismiss: () -> Unit,
    onSave: (FormInput) -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = if (editing != null) strings.assistantFormEditTitle else strings.assistantNewFormTitle,
        onDismiss = onDismiss,
        heightFraction = null,
        icon = Icons.AutoMirrored.Outlined.Assignment,
    ) {
        if (loadingDetail) {
            SkeletonLines(lines = 5, modifier = Modifier.padding(vertical = 8.dp))
            return@SheetOverlay
        }

        // Re-seed all fields whenever the sheet opens for a different form (or for create).
        val seedKey = editing?.id ?: 0
        var title by remember(seedKey, visible) { mutableStateOf(editing?.title.orEmpty()) }
        var description by remember(seedKey, visible) { mutableStateOf(editing?.description.orEmpty()) }
        // Subject is locked once a form exists (mirrors web: subject can't change on edit).
        var subject by remember(seedKey, visible) {
            mutableStateOf(subjects.firstOrNull { it.id == editing?.subjectId })
        }
        var openAt by remember(seedKey, visible) { mutableStateOf(editing?.openAt?.let(::parseIso)) }
        var closeAt by remember(seedKey, visible) { mutableStateOf(editing?.closeAt?.let(::parseIso)) }
        val questions = remember(seedKey, visible) {
            (editing?.questions.orEmpty().map { QuestionDraft(it.id, it.label, it.type, it.required, it.options) })
                .toMutableStateList()
        }
        var pickingOpen by remember { mutableStateOf(false) }
        var pickingClose by remember { mutableStateOf(false) }
        var localError by remember(seedKey, visible) { mutableStateOf<String?>(null) }

        // The builder can grow tall (many questions × options), so cap the body at most of the
        // screen and let it scroll — the sheet header stays pinned and "Sačuvaj" is always reachable.
        val maxBodyHeight = LocalConfiguration.current.screenHeightDp.dp * 0.74f
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = maxBodyHeight)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassTextField(value = title, onValueChange = { title = it }, label = strings.assistantFormNameLabel, leadingIcon = Icons.Outlined.Title)
            GlassTextField(value = description, onValueChange = { description = it }, label = strings.assistantFormDescriptionLabel, leadingIcon = Icons.AutoMirrored.Outlined.Notes)

            if (editing == null) {
                GlassDropdown(
                    options = subjects,
                    selected = subject,
                    onSelect = { subject = it },
                    label = { "${it.academicYear} ${it.name}".trim() },
                    placeholder = strings.assistantSubjectOptionalPlaceholder,
                )
            }

            GlassGhostButton(
                text = openAt?.let(::formatPickerLabel) ?: strings.assistantFormOpenFromPlaceholder,
                icon = Icons.Outlined.CalendarMonth,
                onClick = { pickingOpen = true },
            )
            GlassGhostButton(
                text = closeAt?.let(::formatPickerLabel) ?: strings.assistantFormCloseAtPlaceholder,
                icon = Icons.Outlined.CalendarMonth,
                onClick = { pickingClose = true },
            )

            Text(strings.assistantFormQuestionsHeader, style = MaterialTheme.typography.titleSmall, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)

            questions.forEachIndexed { idx, q ->
                QuestionEditor(
                    draft = q,
                    onRemove = { questions.removeAt(idx) },
                )
            }

            GlassGhostButton(
                text = strings.assistantFormAddQuestionAction,
                icon = Icons.Outlined.Add,
                onClick = { questions.add(QuestionDraft(null, "", "text", false, emptyList())) },
            )

            (localError ?: error)?.let { ErrorBanner(it) }

            GlassButton(
                text = strings.actionSave,
                icon = Icons.Outlined.Save,
                enabled = title.isNotBlank() && !busy,
                loading = busy,
                loadingText = strings.savingLabel,
                onClick = {
                    localError = validate(title, questions, strings)
                    if (localError != null) return@GlassButton
                    onSave(
                        FormInput(
                            title = title.trim(),
                            description = description.trim().ifBlank { null },
                            subjectId = subject?.id,
                            openAt = openAt?.toString(),
                            closeAt = closeAt?.toString(),
                            isActive = editing?.isActive,
                            questions = questions.mapIndexed { i, q ->
                                QuestionInput(
                                    id = q.id,
                                    label = q.label.trim(),
                                    type = q.type,
                                    required = q.required,
                                    options = if (typeHasOptions(q.type)) q.options.map { it.trim() }.filter { it.isNotBlank() } else emptyList(),
                                    position = i,
                                )
                            },
                        ),
                    )
                },
            )
        }

        if (pickingOpen) {
            DateTimePickerDialog(initial = openAt, onDismiss = { pickingOpen = false }, onConfirm = { openAt = it; pickingOpen = false })
        }
        if (pickingClose) {
            DateTimePickerDialog(initial = closeAt, onDismiss = { pickingClose = false }, onConfirm = { closeAt = it; pickingClose = false })
        }
    }
}

@Composable
private fun QuestionEditor(draft: QuestionDraft, onRemove: () -> Unit) {
    val strings = LocalStrings.current
    val types = remember(strings) { questionTypes(strings) }
    GlassCard(modifier = Modifier.fillMaxWidth(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp)) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(strings.assistantFormQuestionLabel, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                CircleIconButton(Icons.Outlined.Delete, onRemove, tint = AppColors.coral, contentDescription = strings.assistantFormRemoveQuestionDescription)
            }
            GlassTextField(value = draft.label, onValueChange = { draft.label = it }, label = strings.assistantFormQuestionTextLabel, leadingIcon = Icons.Outlined.Quiz)
            GlassDropdown(
                options = types,
                selected = types.firstOrNull { it.value == draft.type },
                onSelect = { draft.type = it.value },
                label = { it.label },
                placeholder = strings.assistantFormQuestionTypePlaceholder,
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(strings.assistantFormRequiredLabel, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, modifier = Modifier.weight(1f))
                Switch(
                    checked = draft.required,
                    onCheckedChange = { draft.required = it },
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = AppColors.onPrimary,
                        checkedTrackColor = AppColors.primary,
                    ),
                )
            }

            if (typeHasOptions(draft.type)) {
                Text(strings.assistantFormOptionsHeader, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted, fontWeight = FontWeight.SemiBold)
                draft.options.forEachIndexed { i, opt ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        GlassTextField(
                            value = opt,
                            onValueChange = { draft.options[i] = it },
                            label = strings.assistantFormOptionNumberFormat(i + 1),
                            modifier = Modifier.weight(1f),
                        )
                        Box(modifier = Modifier.size(8.dp))
                        CircleIconButton(Icons.Outlined.Delete, { draft.options.removeAt(i) }, tint = AppColors.coral, contentDescription = strings.assistantFormRemoveOptionDescription)
                    }
                }
                GlassGhostButton(text = strings.assistantFormAddOptionAction, icon = Icons.Outlined.Add, onClick = { draft.options.add("") })
            }
        }
    }
}

/** Builder-side validation, mirrors the web FormBuilder rules. Returns an error or null. */
private fun validate(title: String, questions: List<QuestionDraft>, strings: Strings): String? {
    if (title.isBlank()) return strings.assistantFormTitleRequiredError
    if (questions.any { it.label.isBlank() }) return strings.assistantFormQuestionTextRequiredError
    if (questions.any { typeHasOptions(it.type) && it.options.none { o -> o.isNotBlank() } }) {
        return strings.assistantFormSelectNeedsOptionError
    }
    return null
}

/** Two-step date then time picker, combined into one [OffsetDateTime] in the device zone. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DateTimePickerDialog(
    initial: OffsetDateTime?,
    onDismiss: () -> Unit,
    onConfirm: (OffsetDateTime) -> Unit,
) {
    val strings = LocalStrings.current
    var pickedDate by remember { mutableStateOf<LocalDate?>(null) }
    val zone = ZoneId.systemDefault()
    val datePickerState = rememberDatePickerState(
        initialSelectedDateMillis = (initial?.toInstant() ?: Instant.now()).toEpochMilli(),
    )

    if (pickedDate == null) {
        DatePickerDialog(
            onDismissRequest = onDismiss,
            confirmButton = {
                TextButton(onClick = {
                    val millis = datePickerState.selectedDateMillis ?: return@TextButton
                    pickedDate = Instant.ofEpochMilli(millis).atZone(ZoneId.of("UTC")).toLocalDate()
                }) { Text(strings.actionNext) }
            },
            dismissButton = { TextButton(onClick = onDismiss) { Text(strings.actionCancel) } },
        ) {
            DatePicker(state = datePickerState)
        }
    } else {
        val initialTime = initial?.toLocalTime() ?: LocalTime.of(10, 0)
        val timePickerState = rememberTimePickerState(initialHour = initialTime.hour, initialMinute = initialTime.minute, is24Hour = true)
        AlertDialog(
            onDismissRequest = onDismiss,
            title = { Text(strings.timePickerTitle) },
            text = { TimePicker(state = timePickerState) },
            confirmButton = {
                TextButton(onClick = {
                    val date = pickedDate ?: return@TextButton
                    val time = LocalTime.of(timePickerState.hour, timePickerState.minute)
                    onConfirm(date.atTime(time).atZone(zone).toOffsetDateTime())
                }) { Text(strings.actionConfirm) }
            },
            dismissButton = { TextButton(onClick = onDismiss) { Text(strings.actionCancel) } },
        )
    }
}

private fun parseIso(iso: String): OffsetDateTime? = runCatching { OffsetDateTime.parse(iso) }.getOrNull()

private fun formatPickerLabel(odt: OffsetDateTime): String {
    val local = odt.atZoneSameInstant(ZoneId.systemDefault())
    return "%02d.%02d.%04d. %02d:%02d".format(local.dayOfMonth, local.monthValue, local.year, local.hour, local.minute)
}
