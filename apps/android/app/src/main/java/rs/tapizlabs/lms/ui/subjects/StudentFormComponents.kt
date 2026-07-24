package rs.tapizlabs.lms.ui.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Notes
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Tag
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.data.model.StudentFormQuestion
import rs.tapizlabs.lms.data.model.StudentFormSummary
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** A single open form on the subject's Forme tab. */
@Composable
fun StudentFormRow(form: StudentFormSummary, onClick: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(
                modifier = Modifier.size(40.dp).clip12().background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.AutoMirrored.Outlined.Assignment, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }

            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(form.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary, maxLines = 2)
                if (!form.description.isNullOrBlank()) {
                    Text(form.description, style = MaterialTheme.typography.bodySmall, color = AppColors.textSecondary, maxLines = 1)
                }
                if (!form.closeAt.isNullOrBlank()) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Icon(Icons.Outlined.Schedule, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(12.dp))
                        Text(strings.formOpenUntilFormat(DateFormat.dateTime(form.closeAt)), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                    }
                }
            }

            if (form.hasResponded) {
                Row(
                    modifier = Modifier.clip(CircleShape).background(AppColors.accentSoft).padding(horizontal = 10.dp, vertical = 5.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(Icons.Outlined.Check, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(12.dp))
                    Text(strings.formRespondedBadge, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.SemiBold, color = AppColors.primary)
                }
            }
        }
    }
}

/**
 * One field for the fill form. Form question types (mirroring the web public form)
 * are `text` / `textarea` / `number` (free text → one string) and `select`
 * (exclusive choice from [StudentFormQuestion.options]). Every form answer is a
 * single string, so a blank answer is represented as an empty string.
 */
@Composable
fun StudentFormField(
    index: Int,
    question: StudentFormQuestion,
    answer: String,
    onChange: (String) -> Unit,
) {
    val strings = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        Row {
            Text(strings.formNumberQuestionFormat(index + 1, question.label), style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary, modifier = Modifier.weight(1f))
            if (question.required) Text(" *", style = MaterialTheme.typography.titleSmall, color = AppColors.coral)
        }

        when (question.type) {
            "select" -> optionLabels(question).forEach { opt ->
                ChoiceRow(label = opt, selected = answer == opt) { onChange(opt) }
            }
            "number" -> GlassTextField(
                value = answer,
                onValueChange = onChange,
                label = strings.formAnswerNumberLabel,
                keyboardType = KeyboardType.Number,
                modifier = Modifier.fillMaxWidth(),
                leadingIcon = Icons.Outlined.Tag,
            )
            else -> GlassTextField(
                value = answer,
                onValueChange = onChange,
                label = strings.formAnswerTextLabel,
                singleLine = question.type != "textarea",
                modifier = Modifier.fillMaxWidth(),
                leadingIcon = Icons.AutoMirrored.Outlined.Notes,
            )
        }
    }
}

@Composable
private fun ChoiceRow(label: String, selected: Boolean, onSelect: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip12()
            .border(1.dp, if (selected) AppColors.primary else AppColors.stroke, RoundedCornerShape(12.dp))
            .background(if (selected) AppColors.accentSoft else Color.Transparent)
            .clickableNoRipple(onSelect)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Box(
            modifier = Modifier.size(18.dp)
                .clip(CircleShape)
                .border(1.5.dp, if (selected) AppColors.primary else AppColors.stroke, CircleShape)
                .background(if (selected) AppColors.primary else Color.Transparent),
            contentAlignment = Alignment.Center,
        ) {
            if (selected) Icon(Icons.Outlined.Check, contentDescription = null, tint = AppColors.onPrimary, modifier = Modifier.size(12.dp))
        }
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary)
    }
}

/** Read-only review of the answer a student already submitted. */
@Composable
fun StudentFormAnswerView(question: StudentFormQuestion, index: Int, values: List<String>) {
    val strings = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
        Text(strings.formNumberQuestionFormat(index + 1, question.label), style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textMuted)
        if (values.isEmpty()) {
            Text(strings.formNoAnswer, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
        } else {
            values.forEach { v ->
                Text(v, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, modifier = Modifier
                    .fillMaxWidth()
                    .clip12()
                    .background(AppColors.card)
                    .padding(horizontal = 12.dp, vertical = 10.dp))
            }
        }
    }
}

@Composable
fun StudentFormSubmitButton(loading: Boolean, enabled: Boolean, onClick: () -> Unit) {
    val strings = LocalStrings.current
    GlassButton(
        text = strings.formSubmitAction,
        onClick = onClick,
        enabled = enabled,
        loading = loading,
        loadingText = strings.formSubmittingLabel,
        icon = Icons.Outlined.Check,
        modifier = Modifier.fillMaxWidth(),
    )
}

private fun Modifier.clip12(): Modifier = this.clip(RoundedCornerShape(12.dp))

/** Flatten a question's dynamic options JSON into selectable labels. */
fun optionLabels(question: StudentFormQuestion): List<String> {
    val opts = question.options ?: return emptyList()
    return when (opts) {
        is JsonArray -> opts.mapNotNull { it.asLabel() }
        is JsonObject -> opts.values.mapNotNull { it.asLabel() }
        else -> emptyList()
    }
}

private fun JsonElement.asLabel(): String? = when (this) {
    is JsonPrimitive -> content.takeIf { it.isNotBlank() }
    is JsonObject -> (this["text"] ?: this["label"] ?: this["value"])?.let { (it as? JsonPrimitive)?.content }
    else -> null
}

/** Render a stored answer (string or array) into display strings. */
fun answerToStrings(value: JsonElement?): List<String> = when (value) {
    null -> emptyList()
    is JsonPrimitive -> value.content.takeIf { it.isNotBlank() }?.let { listOf(it) } ?: emptyList()
    is JsonArray -> value.jsonArray.mapNotNull { (it as? JsonPrimitive)?.content?.takeIf { c -> c.isNotBlank() } }
    else -> emptyList()
}

/** Convert the in-memory answer map (questionId → string) into a wire payload. */
fun answersToWire(answers: Map<Int, String>): Map<String, JsonElement> =
    answers.mapNotNull { (qid, value) ->
        if (value.isBlank()) null else qid.toString() to (JsonPrimitive(value) as JsonElement)
    }.toMap()

/**
 * The fill / review surface shown inside the subject's form SheetOverlay. Opens
 * read-only when the student already responded (showing their answer), otherwise
 * renders the questions with a submit button. Each form gets its own keyed VM.
 */
@Composable
fun StudentFormFillSheet(
    summary: StudentFormSummary,
    onClose: () -> Unit,
    onSubmitted: () -> Unit,
    vm: StudentFormViewModel = hiltViewModel(key = "form-${summary.id}"),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val strings = LocalStrings.current

    LaunchedEffect(summary.id) { vm.load(summary.id, summary.subjectId, summary.hasResponded) }
    LaunchedEffect(state.error) { state.error?.let { toast.info(it); vm.clearError() } }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (!state.description.isNullOrBlank()) {
            Text(state.description!!, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }

        when {
            state.loading -> SkeletonList(count = 4)

            state.isReadOnly -> {
                val submitted = state.submittedAnswers.orEmpty()
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Outlined.Check, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
                    Text(strings.formSubmittedThanks, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.primary)
                }
                LazyColumn(
                    modifier = Modifier.fillMaxWidth().heightIn(max = 460.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    itemsIndexed(state.questions, key = { _, q -> q.id }) { i, q ->
                        StudentFormAnswerView(question = q, index = i, values = submitted[q.id].orEmpty())
                    }
                }
            }

            else -> {
                LazyColumn(
                    modifier = Modifier.fillMaxWidth().heightIn(max = 420.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    itemsIndexed(state.questions, key = { _, q -> q.id }) { i, q ->
                        StudentFormField(
                            index = i,
                            question = q,
                            answer = state.answers[q.id].orEmpty(),
                            onChange = { vm.setAnswer(q.id, it) },
                        )
                    }
                }
                StudentFormSubmitButton(
                    loading = state.submitting,
                    enabled = state.canSubmit && !state.submitting,
                    onClick = { vm.submit(onSubmitted) },
                )
            }
        }
    }
}
