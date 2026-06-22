package rs.tapizlms.app.ui.assistant.scores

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.Grading
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.AssistantScoreRow
import rs.tapizlms.app.data.model.ScoreColumn
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassTextField
import rs.tapizlms.app.ui.components.LoadingState
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantScoresScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    vm: AssistantScoresViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    BackHandler(enabled = state.openSheet != null) { vm.closeSheet() }

    val sheet = state.openSheet

    Box(Modifier.fillMaxSize()) {
        if (sheet == null) {
            // Sheet list.
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 120.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                state.error?.let { item { ErrorBanner(it) } }
                if (state.loading) {
                    item { SkeletonList(count = 3) }
                } else if (state.sheets.isEmpty()) {
                    item { EmptyState("Nema tabela poena", "Tabele poena se kreiraju na vebu.", icon = Icons.AutoMirrored.Outlined.Grading) }
                } else {
                    items(state.sheets, key = { it.id }) { s ->
                        GlassCard(Modifier.fillMaxWidth(), onClick = { vm.openSheet(s.id) }) {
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
            val query = state.query.trim().lowercase()
            val rows = sheet.rows.filter { query.isBlank() || it.displayName.lowercase().contains(query) || (it.indexNumber ?: "").contains(query) }
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 120.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    GlassTextField(value = state.query, onValueChange = vm::setQuery, label = "Pretraži studenta")
                }
                if (state.sheetLoading) {
                    item { LoadingState(Modifier.height(120.dp)) }
                } else if (rows.isEmpty()) {
                    item { EmptyState("Nema studenata", "Nijedan red ne odgovara pretrazi.", icon = Icons.AutoMirrored.Outlined.Grading) }
                } else {
                    items(rows, key = { it.id }) { row -> StudentScoreCard(row, sheet.columns) }
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter))
        AppTopBar(
            onBack = if (sheet != null) ({ vm.closeSheet() }) else onBack,
            title = sheet?.name ?: subjectName,
            subtitle = if (sheet != null) "Poeni" else "Tabele poena",
            insetTop = true,
            modifier = Modifier.padding(horizontal = 20.dp),
        )
    }
}

/**
 * One student as a COMPACT, tappable row: name + index on the left, the headline
 * value (Ukupno / Ocena) on the right. Tapping expands the full per-column
 * breakdown. This keeps a 160-student sheet scannable — you scroll names and
 * totals, and only open the rows you care about.
 */
@Composable
private fun StudentScoreCard(row: AssistantScoreRow, columns: List<ScoreColumn>) {
    var expanded by rememberSaveable(row.id) { mutableStateOf(false) }
    val sortedCols = remember(columns) { columns.sortedBy { it.position } }
    // Headline = "Ukupno" if present, else "Ocena", else the last column.
    val headlineCol = remember(sortedCols) {
        sortedCols.firstOrNull { it.name.equals("Ukupno", true) }
            ?: sortedCols.firstOrNull { it.name.equals("Ocena", true) }
            ?: sortedCols.lastOrNull()
    }
    val headlineValue = headlineCol?.let { formatScore(row.computedCells[it.id]) } ?: "—"

    GlassCard(Modifier.fillMaxWidth(), onClick = { expanded = !expanded }) {
        Column(verticalArrangement = Arrangement.spacedBy(if (expanded) 8.dp else 0.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(row.displayName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
                    row.indexNumber?.takeIf { it.isNotBlank() }?.let {
                        Text("#$it", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                    }
                }
                // Headline value pill — the at-a-glance number per student.
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(AppColors.accentSoft)
                        .padding(horizontal = 12.dp, vertical = 6.dp),
                ) {
                    Text(headlineValue, style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold, maxLines = 1)
                }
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
                        val value = formatScore(row.computedCells[col.id])
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(AppColors.cardSubtle)
                                .padding(horizontal = 10.dp, vertical = 4.dp),
                        ) {
                            Text(value, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary)
                        }
                    }
                }
            }
        }
    }
}

/**
 * Formats a computed score cell. The backend sends raw doubles as strings, which
 * can carry float noise ("61.129999999999995"); round numeric values to at most
 * two decimals and drop a trailing ".0". Non-numeric cells pass through; blanks
 * render as an em dash.
 */
private fun formatScore(raw: String?): String {
    val s = raw?.trim().orEmpty()
    if (s.isBlank()) return "—"
    val n = s.toDoubleOrNull() ?: return s
    val rounded = Math.round(n * 100.0) / 100.0
    return if (rounded % 1.0 == 0.0) rounded.toLong().toString()
    else rounded.toString().trimEnd('0').trimEnd('.')
}
