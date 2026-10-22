package rs.tapizlabs.lms.ui.scores

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import rs.tapizlabs.lms.ui.components.SkeletonLines
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.ScoreColumn
import rs.tapizlabs.lms.data.model.ScoreSheetRef
import rs.tapizlabs.lms.data.model.scoreOverview
import rs.tapizlabs.lms.data.model.effectivePassThreshold
import rs.tapizlabs.lms.data.model.displayPoints
import rs.tapizlabs.lms.data.model.StudentSheetView
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.buttonClick
import rs.tapizlabs.lms.ui.components.StatusStylePageHeader
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun ScoresScreen(
    vm: ScoresViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    Refreshable(refreshing = state.refreshing, onRefresh = vm::pullRefresh, modifier = Modifier.systemBarsPadding()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().testTag("scores-list"),
            contentPadding = androidx.compose.foundation.layout.PaddingValues(
                start = 20.dp, end = 20.dp, top = 4.dp, bottom = 120.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item("header") {
                StatusStylePageHeader(
                    title = strings.scoresTitle,
                    subtitle = strings.scoresSubtitle,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
            }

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

@Composable
internal fun SheetCard(
    sheet: ScoreSheetRef,
    expanded: Boolean,
    loading: Boolean,
    detail: StudentSheetView?,
    onToggle: () -> Unit,
) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).testTag("score-sheet:${sheet.id}")
                .buttonClick(onClick = onToggle)
                .semantics { stateDescription = if (expanded) strings.accessibilityExpanded else strings.accessibilityCollapsed },
                verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(
                        sheet.name,
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textPrimary,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (sheet.academicYear.isNotBlank()) {
                        Text(sheet.academicYear, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                    }
                }
                Spacer(Modifier.size(8.dp))
                Icon(
                    if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                    contentDescription = null,
                    tint = AppColors.textMuted,
                )
            }

            AnimatedVisibility(visible = expanded) {
                Column(Modifier.padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    HorizontalDivider(color = AppColors.stroke)
                    when {
                        loading -> SkeletonLines(lines = 3, modifier = Modifier.padding(vertical = 4.dp))

                        detail == null -> Text(
                            strings.scoresLoadErrorFallback,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )

                        detail.row == null -> Text(strings.scoresNotEntered, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)

                        detail.columns.isEmpty() -> Text(
                            strings.scoresNoColumnsYet,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )

                        else -> {
                            detail.scoreOverview()?.let { overview ->
                                Column(Modifier.fillMaxWidth().testTag("score-overview").clip(RoundedCornerShape(12.dp)).background(AppColors.cardSubtle).padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(strings.scoresOverview, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                                    Text("${overview.earned.displayPoints()} / ${overview.maximum.displayPoints()}", style = MaterialTheme.typography.headlineSmall, color = AppColors.textPrimary)
                                    if (overview.requirements > 0) Text(
                                        if (overview.missing == 0) strings.scoresRequirementsMet else strings.scoresRequirementsMissing(overview.missing, overview.requirements),
                                        style = MaterialTheme.typography.bodyMedium, color = if (overview.missing == 0) AppColors.mint else AppColors.warning,
                                    )
                                }
                            }
                            detail.columns.sortedBy { it.position }.forEach { col -> ScoreCellRow(col, detail.cellValue(col.id)) }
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
    val strings = LocalStrings.current
    val passed = col.effectivePassThreshold()?.let { thr ->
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
            .testTag("score-cell:${col.id}")
            .semantics(mergeDescendants = true) {
                if (passed != null) stateDescription = if (passed) strings.scoresThresholdMet else strings.scoresThresholdMissing
            }
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(col.name, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary)
            col.maxPoints?.let {
                Text(strings.scoresMaximum(it.displayPoints()), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
        }
        Text(
            value.ifBlank { "–" },
            style = MaterialTheme.typography.titleMedium,
            color = valueColor,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.End,
            modifier = Modifier.widthIn(max = 128.dp).padding(start = 12.dp),
        )
    }
}

/** Reads a column's computed value for the student's row (empty when no row). */
private fun StudentSheetView.cellValue(columnId: Int): String =
    row?.computedCells?.get(columnId).orEmpty()
