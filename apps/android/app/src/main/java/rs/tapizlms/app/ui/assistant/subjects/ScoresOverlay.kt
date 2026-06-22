package rs.tapizlms.app.ui.assistant.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Grading
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.data.model.StudentRef
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.LoadingState
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.theme.AppColors

/**
 * One student's points across all of the subject's score sheets, shown as a
 * blurred bottom-sheet overlay opened straight from the roster row's Poeni icon
 * (no sheet picking / re-searching). Per sheet: a card with the headline value
 * and the full per-column breakdown. Read-only — editing stays web-only.
 */
@Composable
fun StudentScoresOverlay(
    student: StudentRef?,
    loading: Boolean,
    scores: List<StudentSheetScore>,
    onDismiss: () -> Unit,
) {
    SheetOverlay(
        visible = student != null,
        title = student?.fullName ?: "Poeni",
        onDismiss = onDismiss,
        heightFraction = 0.85f,
    ) {
        if (student == null) return@SheetOverlay
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
            student.indexLabel?.let {
                Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.primary, fontWeight = FontWeight.Medium)
                Spacer(Modifier.height(12.dp))
            }
            when {
                loading -> LoadingState(Modifier.height(160.dp))
                scores.isEmpty() -> EmptyState(
                    "Nema poena",
                    "Ovaj student nije u tabelama poena ovog predmeta.",
                    icon = Icons.AutoMirrored.Outlined.Grading,
                )
                else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(scores, key = { it.sheetId }) { s -> SheetScoreCard(s) }
                }
            }
        }
    }
}

/** One sheet's contribution to the student: headline value + per-column breakdown. */
@Composable
private fun SheetScoreCard(score: StudentSheetScore) {
    val sortedCols = score.columns.sortedBy { it.position }
    val headlineCol = sortedCols.firstOrNull { it.name.equals("Ukupno", true) }
        ?: sortedCols.firstOrNull { it.name.equals("Ocena", true) }
        ?: sortedCols.lastOrNull()
    val cells = score.row?.computedCells.orEmpty()
    val headline = headlineCol?.let { formatScore(cells[it.id]) } ?: "—"

    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(score.sheetName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f), maxLines = 1)
                Box(
                    modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(AppColors.accentSoft).padding(horizontal = 12.dp, vertical = 6.dp),
                ) { Text(headline, style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold) }
            }
            sortedCols.forEach { col ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(col.name, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, modifier = Modifier.weight(1f))
                    Box(
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(AppColors.cardSubtle).padding(horizontal = 10.dp, vertical = 4.dp),
                    ) { Text(formatScore(cells[col.id]), style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary) }
                }
            }
        }
    }
}

/** Rounds a computed score cell to ≤2 decimals, drops trailing ".0"; blanks → em dash. */
private fun formatScore(raw: String?): String {
    val s = raw?.trim().orEmpty()
    if (s.isBlank()) return "—"
    val n = s.toDoubleOrNull() ?: return s
    val rounded = Math.round(n * 100.0) / 100.0
    return if (rounded % 1.0 == 0.0) rounded.toLong().toString()
    else rounded.toString().trimEnd('0').trimEnd('.')
}
