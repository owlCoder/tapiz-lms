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
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.data.model.AssistantScoreRow
import rs.tapizlms.app.data.model.AssistantScoreSheet
import rs.tapizlms.app.data.model.AssistantSheetView
import rs.tapizlms.app.data.model.ScoreColumn
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.LoadingState
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Read-only score sheets shown as a bottom-sheet overlay over the roster (merged
 * from the old standalone Poeni route to avoid a duplicate student list). Lists
 * the subject's sheets; opening one shows its per-student rows with an expandable
 * per-column breakdown. The host blurs its content behind this.
 */
@Composable
fun ScoresOverlay(
    visible: Boolean,
    loading: Boolean,
    sheets: List<AssistantScoreSheet>,
    openSheet: AssistantSheetView?,
    sheetLoading: Boolean,
    query: String,
    onQuery: (String) -> Unit,
    onOpenSheet: (Int) -> Unit,
    onBackToList: () -> Unit,
    onDismiss: () -> Unit,
) {
    // Sheet detail has its own back (to the list); the list dismisses the overlay.
    SheetOverlay(
        visible = visible,
        title = openSheet?.name ?: "Poeni",
        onDismiss = if (openSheet != null) onBackToList else onDismiss,
        heightFraction = 0.9f,
    ) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
            if (openSheet == null) {
                when {
                    loading -> SkeletonList(count = 3)
                    sheets.isEmpty() -> EmptyState("Nema tabela poena", "Tabele poena se kreiraju na vebu.", icon = Icons.AutoMirrored.Outlined.Grading)
                    else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(sheets, key = { it.id }) { s ->
                            GlassCard(Modifier.fillMaxWidth(), onClick = { onOpenSheet(s.id) }) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text(s.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                                        Text(s.academicYear, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                                    }
                                    Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
                                }
                            }
                        }
                    }
                }
            } else {
                val q = query.trim().lowercase()
                val rows = openSheet.rows.filter { q.isBlank() || it.displayName.lowercase().contains(q) || (it.indexNumber ?: "").contains(q) }
                InlineSearchField(value = query, onValueChange = onQuery, placeholder = "Pretraži studenta")
                Spacer(Modifier.height(12.dp))
                when {
                    sheetLoading -> LoadingState(Modifier.height(120.dp))
                    rows.isEmpty() -> EmptyState("Nema studenata", "Nijedan red ne odgovara pretrazi.", icon = Icons.AutoMirrored.Outlined.Grading)
                    else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(rows, key = { it.id }) { row -> StudentScoreCard(row, openSheet.columns) }
                    }
                }
            }
        }
    }
}

/** One student row: initials + name + index on the left, headline value on the right; tap to expand columns. */
@Composable
private fun StudentScoreCard(row: AssistantScoreRow, columns: List<ScoreColumn>) {
    var expanded by rememberSaveable(row.id) { mutableStateOf(false) }
    val sortedCols = remember(columns) { columns.sortedBy { it.position } }
    val headlineCol = remember(sortedCols) {
        sortedCols.firstOrNull { it.name.equals("Ukupno", true) }
            ?: sortedCols.firstOrNull { it.name.equals("Ocena", true) }
            ?: sortedCols.lastOrNull()
    }
    val headlineValue = headlineCol?.let { formatScore(row.computedCells[it.id]) } ?: "—"
    val initials = row.displayName.split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("").ifBlank { "?" }

    GlassCard(Modifier.fillMaxWidth(), onClick = { expanded = !expanded }) {
        Column(verticalArrangement = Arrangement.spacedBy(if (expanded) 8.dp else 0.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Text(initials, style = MaterialTheme.typography.titleSmall, color = AppColors.primary, fontWeight = FontWeight.Bold) }
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Text(row.displayName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
                    row.indexNumber?.takeIf { it.isNotBlank() }?.let {
                        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.primary, fontWeight = FontWeight.Medium)
                    }
                }
                Box(
                    modifier = Modifier.clip(RoundedCornerShape(10.dp)).background(AppColors.accentSoft).padding(horizontal = 12.dp, vertical = 6.dp),
                ) { Text(headlineValue, style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold, maxLines = 1) }
                Icon(
                    if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                    contentDescription = null,
                    tint = AppColors.textMuted,
                    modifier = Modifier.padding(start = 6.dp),
                )
            }
            if (expanded) {
                sortedCols.forEach { col ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(col.name, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, modifier = Modifier.weight(1f))
                        Box(
                            modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(AppColors.cardSubtle).padding(horizontal = 10.dp, vertical = 4.dp),
                        ) { Text(formatScore(row.computedCells[col.id]), style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary) }
                    }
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
