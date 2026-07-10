package rs.tapizlabs.lms.ui.assistant.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CalendarToday
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.DriveFileRenameOutline
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material.icons.outlined.School
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Tag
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.AvailableStudent
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.model.UpdateSubjectRequest
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.SkeletonLines
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Edit sheet for the handful of subject fields the app lets an assistant change.
 * Heavy structure (session-type limits map, etc.) stays web-only; here we expose
 * name / code / academic year / smer / absence threshold.
 */
@Composable
fun EditSubjectSheet(
    visible: Boolean,
    subject: Subject?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (UpdateSubjectRequest) -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(visible = visible, title = strings.assistantEditSubjectTitle, onDismiss = onDismiss, heightFraction = null, icon = Icons.AutoMirrored.Outlined.MenuBook) {
        var name by remember(subject?.id) { mutableStateOf(subject?.name.orEmpty()) }
        var code by remember(subject?.id) { mutableStateOf(subject?.code.orEmpty()) }
        var year by remember(subject?.id) { mutableStateOf(subject?.academicYear.orEmpty()) }
        var smer by remember(subject?.id) { mutableStateOf(subject?.smer.orEmpty()) }
        var threshold by remember(subject?.id) { mutableStateOf((subject?.absenceThreshold ?: 0).toString()) }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            LabeledField(strings.assistantSubjectNameLabel) {
                GlassTextField(value = name, onValueChange = { name = it }, label = strings.assistantSubjectNameLabel, leadingIcon = Icons.AutoMirrored.Outlined.MenuBook)
            }
            LabeledField(strings.assistantSubjectCodeLabel) {
                GlassTextField(value = code, onValueChange = { code = it }, label = strings.assistantSubjectCodeLabel, leadingIcon = Icons.Outlined.Tag)
            }
            LabeledField(strings.assistantSubjectYearLabel) {
                GlassTextField(value = year, onValueChange = { year = it }, label = strings.assistantSubjectYearLabel, leadingIcon = Icons.Outlined.CalendarToday)
            }
            LabeledField(strings.studyProgramLabel) {
                GlassTextField(value = smer, onValueChange = { smer = it }, label = strings.studyProgramLabel, leadingIcon = Icons.Outlined.School)
            }
            LabeledField(strings.assistantAbsenceThresholdLabel) {
                GlassTextField(
                    value = threshold,
                    onValueChange = { v -> threshold = v.filter { it.isDigit() } },
                    label = strings.assistantAbsenceThresholdLabel,
                    keyboardType = KeyboardType.Number,
                    leadingIcon = Icons.Outlined.Tag,
                )
            }
            GlassButton(
                text = strings.actionSave,
                icon = Icons.Outlined.Save,
                loading = busy,
                loadingText = strings.savingLabel,
                onClick = {
                    onSave(
                        UpdateSubjectRequest(
                            name = name.trim().ifBlank { null },
                            code = code.trim().ifBlank { null },
                            academicYear = year.trim().ifBlank { null },
                            smer = smer.trim().ifBlank { null },
                            absenceThreshold = threshold.toIntOrNull(),
                        ),
                    )
                },
            )
        }
    }
}

/**
 * Add-students picker: live-searches available (not-yet-enrolled) students, lets
 * the assistant multi-select, then enrols them (single or bulk). Mirrors the web
 * available-students flow.
 */
@Composable
fun AddStudentsSheet(
    visible: Boolean,
    state: AssistantSubjectDetailUiState,
    onDismiss: () -> Unit,
    onQuery: (String) -> Unit,
    onToggle: (Int) -> Unit,
    onConfirm: () -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(visible = visible, title = strings.assistantAddStudentsTitle, onDismiss = onDismiss, heightFraction = 0.82f, icon = Icons.Outlined.PersonAdd) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassTextField(
                value = state.pickerQuery,
                onValueChange = onQuery,
                label = strings.assistantSearchNameIndexPlaceholder,
                leadingIcon = Icons.Outlined.Search,
            )

            Box(Modifier.fillMaxWidth().heightIn(min = 120.dp, max = 360.dp)) {
                when {
                    state.pickerLoading -> SkeletonLines(lines = 5, modifier = Modifier.padding(vertical = 8.dp))
                    state.pickerResults.isEmpty() -> EmptyState(
                        strings.searchNoResultsTitle,
                        if (state.pickerQuery.isBlank()) strings.assistantTypeToSearchHint else strings.assistantNoResultsStudentSubtitle,
                        icon = Icons.Outlined.Search,
                    )
                    else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(state.pickerResults, key = { it.id }) { student ->
                            AvailableStudentRow(
                                student = student,
                                selected = student.id in state.selectedToEnroll,
                                onToggle = { onToggle(student.id) },
                            )
                        }
                    }
                }
            }

            GlassButton(
                text = if (state.selectedToEnroll.isEmpty()) strings.assistantSelectStudentsAction
                else strings.assistantEnrollCountFormat(state.selectedToEnroll.size),
                icon = Icons.Outlined.PersonAdd,
                enabled = state.selectedToEnroll.isNotEmpty() && !state.busy,
                loading = state.busy,
                loadingText = strings.assistantEnrollingLabel,
                onClick = onConfirm,
            )
        }
    }
}

@Composable
private fun AvailableStudentRow(student: AvailableStudent, selected: Boolean, onToggle: () -> Unit) {
    val border = if (selected) AppColors.primary else AppColors.stroke
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) AppColors.accentSoft else AppColors.cardSubtle)
            .clickableNoRipple(onToggle)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(student.fullName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
            Text(
                listOfNotNull(
                    student.indexNumber.takeIf { it > 0 }?.let { "#$it" },
                    student.smer.ifBlank { null },
                ).joinToString(" · "),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                maxLines = 1,
            )
        }
        Box(
            modifier = Modifier
                .size(26.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(if (selected) AppColors.primary else AppColors.cardSubtle),
            contentAlignment = Alignment.Center,
        ) {
            if (selected) Icon(Icons.Outlined.Check, contentDescription = LocalStrings.current.assistantSelectedDescription, tint = AppColors.onPrimary, modifier = Modifier.size(16.dp))
        }
    }
}

/** Single-field rename sheet for a document or folder; save disabled until non-blank & changed. */
@Composable
fun RenameDocumentSheet(
    visible: Boolean,
    isFolder: Boolean,
    current: String,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = if (isFolder) strings.assistantRenameFolderTitle else strings.assistantRenameDocumentTitle,
        onDismiss = onDismiss,
        heightFraction = null,
        icon = Icons.Outlined.DriveFileRenameOutline,
    ) {
        var name by remember(current) { mutableStateOf(current) }
        val fieldLabel = if (isFolder) strings.assistantFolderNameLabel else strings.assistantDocumentNameLabel
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            LabeledField(fieldLabel) {
                GlassTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = fieldLabel,
                    leadingIcon = if (isFolder) Icons.Outlined.Folder else Icons.Outlined.Description,
                )
            }
            GlassButton(
                text = strings.actionSave,
                icon = Icons.Outlined.Save,
                enabled = name.trim().isNotBlank() && name.trim() != current.trim(),
                onClick = { onConfirm(name.trim()) },
            )
        }
    }
}

/** Small caption above a field so its purpose stays visible once the user has typed content. */
@Composable
private fun LabeledField(label: String, field: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
        field()
    }
}
