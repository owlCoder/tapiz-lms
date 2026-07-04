package rs.tapizlabs.lms.ui.scores

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import rs.tapizlabs.lms.ui.components.SkeletonLines
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.ScoreColumn
import rs.tapizlabs.lms.data.model.ScoreSheetRef
import rs.tapizlabs.lms.data.model.StudentScoreSubject
import rs.tapizlabs.lms.data.model.StudentSheetView
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource

@Composable
fun ScoresScreen(
    onBack: () -> Unit,
    vm: ScoresViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val headerHazeState = remember { HazeState() }
    val strings = LocalStrings.current

    Refreshable(refreshing = state.refreshing, onRefresh = vm::pullRefresh) {
      androidx.compose.material3.Scaffold(
        containerColor = androidx.compose.ui.graphics.Color.Transparent,
        contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
        topBar = {
            FrostedTopBar(headerHazeState) {
                AppTopBar(
                    onBack = onBack,
                    title = strings.scoresTitle,
                    subtitle = strings.scoresSubtitle,
                    insetTop = true,
                    modifier = Modifier.padding(horizontal = 20.dp),
                )
            }
        },
      ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = androidx.compose.foundation.layout.PaddingValues(
                start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 40.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            when {
                state.loading -> item { SkeletonList(count = 3) }
                state.subjects.isEmpty() -> item {
                    EmptyState(strings.scoresEmptyTitle, strings.scoresEmptySubtitle)
                }
                else -> state.subjects.forEach { group ->
                    item(key = "subj-${group.subject.id}") {
                        SectionHeader(group.subject.name, Icons.Outlined.EmojiEvents)
                    }
                    items(group.sheets, key = { "sheet-${it.id}" }) { sheet ->
                        SheetCard(
                            sheet = sheet,
                            expanded = state.expandedSheetId == sheet.id,
                            loading = sheet.id in state.loadingSheetIds,
                            detail = state.sheets[sheet.id],
                            onToggle = { vm.toggleSheet(sheet.id) },
                        )
                    }
                }
            }
        }
      }
    }
}

@Composable
private fun SheetCard(
    sheet: ScoreSheetRef,
    expanded: Boolean,
    loading: Boolean,
    detail: StudentSheetView?,
    onToggle: () -> Unit,
) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onToggle) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(
                        sheet.name,
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textPrimary,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                    )
                    if (sheet.academicYear.isNotBlank()) {
                        Text(sheet.academicYear, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                    }
                }
                // Show a running total chip once the detail is loaded.
                detail?.let { TotalChip(it) }
                Spacer(Modifier.size(8.dp))
                Icon(
                    if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                    contentDescription = null,
                    tint = AppColors.textMuted,
                )
            }

            AnimatedVisibility(visible = expanded) {
                Column(Modifier.padding(top = 12.dp)) {
                    when {
                        loading -> SkeletonLines(lines = 3, modifier = Modifier.padding(vertical = 4.dp))

                        detail == null -> Text(
                            strings.scoresLoadErrorFallback,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )

                        detail.columns.isEmpty() -> Text(
                            strings.scoresNoColumnsYet,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )

                        else -> detail.columns.sortedBy { it.position }.forEach { col ->
                            ScoreCellRow(col, detail.cellValue(col.id))
                        }
                    }
                }
            }
        }
    }
}

/** One column → value row inside an expanded sheet. */
@Composable
private fun ScoreCellRow(col: ScoreColumn, value: String) {
    val passed = col.passThreshold?.let { thr ->
        value.toDoubleOrNull()?.let { it >= thr }
    }
    val valueColor = when (passed) {
        true -> AppColors.mint
        false -> AppColors.coral
        null -> AppColors.textPrimary
    }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 8.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(col.name, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, maxLines = 1)
            col.maxPoints?.let {
                Text("max ${it.trimNumber()}", style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
        }
        Text(
            value.ifBlank { "–" },
            style = MaterialTheme.typography.titleMedium,
            color = valueColor,
            fontWeight = FontWeight.Bold,
        )
    }
}

/** Sum of numeric cell values, shown as a quick total chip on the sheet header. */
@Composable
private fun TotalChip(detail: StudentSheetView) {
    val total = detail.columns.sumOf { detail.cellValue(it.id).toDoubleOrNull() ?: 0.0 }
    if (total <= 0.0) return
    Text(
        "${total.trimNumber()} b",
        style = MaterialTheme.typography.labelMedium,
        color = AppColors.primary,
        fontWeight = FontWeight.Bold,
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(AppColors.accentSoft)
            .padding(horizontal = 10.dp, vertical = 5.dp),
    )
}

/** Reads a column's computed value for the student's row (empty when no row). */
private fun StudentSheetView.cellValue(columnId: Int): String =
    row?.computedCells?.get(columnId).orEmpty()

/** "12.0" → "12", "7.5" → "7.5" — drop trailing ".0" for clean point display. */
private fun Double.trimNumber(): String =
    if (this % 1.0 == 0.0) toInt().toString() else toString()
