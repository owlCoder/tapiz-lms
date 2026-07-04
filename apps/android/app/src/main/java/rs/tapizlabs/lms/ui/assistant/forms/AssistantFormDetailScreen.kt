package rs.tapizlabs.lms.ui.assistant.forms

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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp


import androidx.compose.material.icons.automirrored.outlined.ListAlt
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.Inbox
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.FormQuestion
import rs.tapizlabs.lms.data.model.FormQuestionStat
import rs.tapizlabs.lms.data.model.FormResponse
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun AssistantFormDetailScreen(
    formId: Int,
    formTitle: String,
    onBack: () -> Unit,
    vm: AssistantFormDetailViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    // 0 = Odgovori (raw responses, default), 1 = Statistika (aggregates).
    var tab by rememberSaveable(formId) { mutableIntStateOf(0) }

    LaunchedEffect(formId) { vm.bind(formId) }

    androidx.compose.material3.Scaffold(
        containerColor = Color.Transparent,
        contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
        topBar = {
            FrostedTopBar(headerHazeState) {
                AppTopBar(
                    onBack = onBack,
                    title = state.form?.title ?: formTitle,
                    subtitle = if (tab == 0) strings.assistantFormTabResponses else strings.assistantFormTabStats,
                    insetTop = true,
                    modifier = Modifier.padding(horizontal = 20.dp),
                )
            }
        },
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            state.form?.description?.takeIf { it.isNotBlank() }?.let { desc ->
                item { GlassCard(Modifier.fillMaxWidth()) { Text(desc, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary) } }
            }

            if (state.loading) {
                item { SkeletonList(count = 3) }
            } else if (state.locked) {
                item {
                    EmptyState(
                        strings.assistantFormsLockedTitle,
                        strings.assistantFormsLockedSubtitle,
                        icon = Icons.Outlined.Lock,
                    )
                }
            } else {
                item {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab(strings.assistantFormTabResponses, Icons.AutoMirrored.Outlined.ListAlt, count = state.responseCount),
                            SegmentTab(strings.assistantFormTabStats, Icons.Outlined.BarChart),
                        ),
                        selectedIndex = tab,
                        onSelect = { tab = it },
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                if (tab == 0) {
                    val questions = state.responses?.questions.orEmpty()
                    val responses = state.responses?.responses.orEmpty()
                    if (responses.isEmpty()) {
                        item { EmptyState(strings.assistantFormNoResponsesTitle, strings.assistantFormNoResponsesSubtitle, icon = Icons.Outlined.Inbox) }
                    } else {
                        itemsIndexed(responses, key = { _, r -> r.id }) { i, r ->
                            ResponseCard(index = i, response = r, questions = questions)
                        }
                    }
                } else {
                    val stats = state.stats?.questions.orEmpty()
                    if (stats.isEmpty()) {
                        item { EmptyState(strings.assistantFormNoResponsesTitle, strings.assistantFormNoStatsSubtitle, icon = Icons.AutoMirrored.Outlined.Assignment) }
                    } else {
                        items(stats, key = { it.id }) { q -> QuestionStatCard(q) }
                    }
                }
            }
        }
    }
}

/** One submitted response: every question with this student's answer. */
@Composable
private fun ResponseCard(index: Int, response: FormResponse, questions: List<FormQuestion>) {
    val strings = LocalStrings.current
    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(strings.assistantFormResponseNumberFormat(index + 1), style = MaterialTheme.typography.titleSmall, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                response.submittedAt?.let { Text(DateFormat.dateTime(it), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted) }
            }
            questions.forEach { q ->
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(q.label, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted, fontWeight = FontWeight.SemiBold)
                    val values = answerStrings(response.answers[q.id.toString()])
                    if (values.isEmpty()) {
                        Text(strings.formNoAnswer, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                    } else {
                        Text(values.joinToString(", "), style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    }
                }
            }
        }
    }
}

/** Flatten a dynamic stored answer (string or array) into display strings. */
private fun answerStrings(value: JsonElement?): List<String> = when (value) {
    null -> emptyList()
    is JsonPrimitive -> value.content.takeIf { it.isNotBlank() }?.let { listOf(it) } ?: emptyList()
    is JsonArray -> value.mapNotNull { (it as? JsonPrimitive)?.content?.takeIf { c -> c.isNotBlank() } }
    else -> emptyList()
}

@Composable
private fun QuestionStatCard(q: FormQuestionStat) {
    val strings = LocalStrings.current
    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(q.text, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            Text(strings.assistantFormResponsesCountFormat(q.totalResponses), style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)

            val options = q.options
            val answers = q.answers
            when {
                !options.isNullOrEmpty() -> options.forEach { opt ->
                    OptionBar(label = opt.text, count = opt.count, percentage = opt.percentage)
                }
                !answers.isNullOrEmpty() -> answers.take(20).forEach { ans ->
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(AppColors.cardSubtle)
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                    ) { Text(ans, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary) }
                }
                else -> Text(strings.assistantFormNoResponsesTitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
        }
    }
}

@Composable
private fun OptionBar(label: String, count: Int, percentage: Double) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, modifier = Modifier.weight(1f))
            Text("$count · ${percentage.toInt()}%", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
        }
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(8.dp)
                .clip(RoundedCornerShape(50))
                .background(AppColors.cardSubtle),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth((percentage.toFloat() / 100f).coerceIn(0f, 1f))
                    .height(8.dp)
                    .clip(RoundedCornerShape(50))
                    .background(AppColors.primary),
            )
        }
    }
}
