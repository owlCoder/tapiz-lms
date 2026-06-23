package rs.tapizlms.app.ui.assistant.forms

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
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.data.model.FormQuestionStat
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantFormDetailScreen(
    formId: Int,
    formTitle: String,
    onBack: () -> Unit,
    vm: AssistantFormDetailViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()

    LaunchedEffect(formId) { vm.bind(formId) }

    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 132.dp, bottom = 120.dp),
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
                        "Forme nisu u tvom planu",
                        "Nadogradnja se obavlja na tapiz.site.",
                        icon = Icons.Outlined.Lock,
                    )
                }
            } else {
                val stats = state.stats?.questions.orEmpty()
                if (stats.isEmpty()) {
                    item { EmptyState("Nema odgovora", "Statistika će se pojaviti kada stignu odgovori.", icon = Icons.AutoMirrored.Outlined.Assignment) }
                } else {
                    items(stats, key = { it.id }) { q -> QuestionStatCard(q) }
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter), hazeState = headerHazeState)
        AppTopBar(onBack = onBack, title = state.form?.title ?: formTitle, subtitle = "Statistika", insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
    }
}

@Composable
private fun QuestionStatCard(q: FormQuestionStat) {
    GlassCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(q.text, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            Text("${q.totalResponses} odgovora", style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)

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
                else -> Text("Nema odgovora", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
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
