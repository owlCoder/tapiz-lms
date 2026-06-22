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
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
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
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 104.dp, bottom = 120.dp),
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
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 104.dp, bottom = 120.dp),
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

        AppTopBar(
            onBack = if (sheet != null) ({ vm.closeSheet() }) else onBack,
            title = sheet?.name ?: subjectName,
            subtitle = if (sheet != null) "Poeni" else "Tabele poena",
            insetTop = true,
            modifier = Modifier.padding(horizontal = 20.dp),
        )
    }
}

/** One student as a card: name/index header + each column's computed value. */
@Composable
private fun StudentScoreCard(row: AssistantScoreRow, columns: List<ScoreColumn>) {
    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(row.displayName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
                    row.indexNumber?.takeIf { it.isNotBlank() }?.let {
                        Text("#$it", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                    }
                }
            }
            columns.sortedBy { it.position }.forEach { col ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(col.name, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, modifier = Modifier.weight(1f))
                    val value = row.computedCells[col.id].orEmpty().ifBlank { "—" }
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
