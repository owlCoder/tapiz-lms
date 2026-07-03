package rs.tapizlabs.lms.ui.assistant.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Grading
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.SkeletonLines
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * One student's points across all of the subject's score sheets, shown as a
 * blurred bottom-sheet overlay opened straight from the roster row's Poeni icon
 * (no sheet picking / re-searching). Per sheet: a card with the headline value
 * and a compact editor for existing non-formula columns.
 */
@Composable
fun StudentScoresOverlay(
    student: StudentRef?,
    loading: Boolean,
    scores: List<StudentSheetScore>,
    savingSheetId: Int?,
    error: String?,
    onSave: (Int, Map<Int, String>) -> Unit,
    onDismiss: () -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = student != null,
        title = strings.assistantStudentScoresTitle,
        onDismiss = onDismiss,
        heightFraction = 0.85f,
        icon = Icons.AutoMirrored.Outlined.Grading,
    ) {
        if (student == null) return@SheetOverlay
        Column(Modifier.fillMaxWidth().weight(1f).padding(horizontal = 20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(student.initials(), style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
                }
                Column(Modifier.padding(start = 12.dp)) {
                    Text(student.fullName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    student.indexLabel?.let {
                        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.primary, fontWeight = FontWeight.Medium)
                    }
                }
            }
            Spacer(Modifier.height(14.dp))
            error?.let {
                ErrorBanner(it)
                Spacer(Modifier.height(12.dp))
            }
            when {
                loading -> SkeletonLines(lines = 4, modifier = Modifier.padding(vertical = 8.dp))
                scores.isEmpty() -> EmptyState(
                    strings.assistantNoScoresTitle,
                    strings.assistantNoScoresSubtitle,
                    icon = Icons.AutoMirrored.Outlined.Grading,
                )
                else -> LazyColumn(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    items(scores, key = { it.sheetId }) { s ->
                        SheetScoreCard(
                            score = s,
                            saving = savingSheetId == s.sheetId,
                            onSave = { onSave(s.sheetId, it) },
                        )
                    }
                }
            }
        }
    }
}

/** One sheet's contribution to the student: headline value + per-column breakdown. */
@Composable
private fun SheetScoreCard(
    score: StudentSheetScore,
    saving: Boolean,
    onSave: (Map<Int, String>) -> Unit,
) {
    val sortedCols = score.columns.sortedBy { it.position }
    val headlineCol = sortedCols.firstOrNull { it.name.equals("Ukupno", true) }
        ?: sortedCols.firstOrNull { it.name.equals("Ocena", true) }
        ?: sortedCols.lastOrNull()
    val cells = score.row?.computedCells.orEmpty()
    val headline = headlineCol?.let { formatScore(cells[it.id]) } ?: "—"
    val editableColumns = remember(score.columns) { sortedCols.filterNot { it.type.equals("formula", true) } }
    var values by remember(score.sheetId, cells) {
        mutableStateOf(editableColumns.associate { it.id to cells[it.id].orEmpty() })
    }
    val dirty = editableColumns.any { values[it.id].orEmpty().trim() != cells[it.id].orEmpty().trim() }
    val strings = LocalStrings.current

    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(score.sheetName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f), maxLines = 1)
                Box(
                    modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(AppColors.accentSoft).padding(horizontal = 12.dp, vertical = 6.dp),
                ) {
                    Text(headline, style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
                }
            }
            if (score.isLocked) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Outlined.Lock, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(18.dp))
                    Text(strings.assistantSheetLockedLabel, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted, modifier = Modifier.padding(start = 8.dp))
                }
            }
            sortedCols.forEach { col ->
                if (col.type.equals("formula", true)) {
                    ComputedScoreRow(label = col.name, value = formatScore(cells[col.id]))
                } else {
                    EditableScoreRow(
                        label = col.name,
                        maxPoints = col.maxPoints,
                        numeric = col.type.equals("number", true),
                        value = values[col.id].orEmpty(),
                        onValueChange = { value -> values = values + (col.id to value) },
                        enabled = !score.isLocked && !saving,
                    )
                }
            }
            if (editableColumns.isNotEmpty() && !score.isLocked) {
                GlassButton(
                    text = strings.assistantSaveScoresAction,
                    onClick = { onSave(values) },
                    modifier = Modifier.padding(top = 8.dp),
                    enabled = dirty,
                    loading = saving,
                    loadingText = strings.savingLabel,
                    icon = Icons.Outlined.Save,
                )
            }
        }
    }
}

@Composable
private fun EditableScoreRow(
    label: String,
    maxPoints: Double?,
    numeric: Boolean,
    value: String,
    onValueChange: (String) -> Unit,
    enabled: Boolean,
) {
    val strings = LocalStrings.current
    val labelBlock: @Composable () -> Unit = {
        Column {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Medium)
            maxPoints?.let {
                Text(strings.assistantMaxPointsFormat(formatScore(it.toString())), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
        }
    }

    if (numeric) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f)) { labelBlock() }
            CompactScoreInput(
                value = value,
                onValueChange = onValueChange,
                keyboardType = KeyboardType.Decimal,
                enabled = enabled,
                modifier = Modifier.width(116.dp),
            )
        }
    } else {
        Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
            labelBlock()
            CompactScoreInput(
                value = value,
                onValueChange = onValueChange,
                keyboardType = KeyboardType.Text,
                enabled = enabled,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun CompactScoreInput(
    value: String,
    onValueChange: (String) -> Unit,
    keyboardType: KeyboardType,
    enabled: Boolean,
    modifier: Modifier,
) {
    val shape = RoundedCornerShape(12.dp)
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        enabled = enabled,
        singleLine = true,
        placeholder = { Text("—", color = AppColors.textMuted) },
        keyboardOptions = KeyboardOptions(keyboardType = keyboardType),
        textStyle = MaterialTheme.typography.bodyLarge.copy(color = AppColors.textPrimary, fontWeight = FontWeight.Medium),
        shape = shape,
        colors = OutlinedTextFieldDefaults.colors(
            focusedContainerColor = AppColors.cardSubtle,
            unfocusedContainerColor = AppColors.cardSubtle,
            disabledContainerColor = AppColors.cardSubtle,
            focusedBorderColor = AppColors.primary,
            unfocusedBorderColor = AppColors.stroke,
            disabledBorderColor = AppColors.stroke,
            cursorColor = AppColors.primary,
        ),
        modifier = modifier.height(52.dp),
    )
}

@Composable
private fun ComputedScoreRow(label: String, value: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(12.dp))
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("fx", style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, modifier = Modifier.padding(start = 8.dp).weight(1f))
        Text(value, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
    }
}

private fun StudentRef.initials(): String =
    fullName.split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("").ifBlank { "?" }

/** Rounds a computed score cell to ≤2 decimals, drops trailing ".0"; blanks → em dash. */
private fun formatScore(raw: String?): String {
    val s = raw?.trim().orEmpty()
    if (s.isBlank()) return "—"
    val n = s.toDoubleOrNull() ?: return s
    val rounded = Math.round(n * 100.0) / 100.0
    return if (rounded % 1.0 == 0.0) rounded.toLong().toString()
    else rounded.toString().trimEnd('0').trimEnd('.')
}
