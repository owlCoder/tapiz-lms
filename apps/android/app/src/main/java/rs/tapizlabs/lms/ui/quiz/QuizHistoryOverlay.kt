package rs.tapizlabs.lms.ui.quiz

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.AttemptAnswerResult
import rs.tapizlabs.lms.data.model.AttemptResult
import rs.tapizlabs.lms.data.model.displayPoints
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
internal fun QuizHistoryOverlay(state: QuizHistoryState, vm: QuizHistoryViewModel) {
    val s = LocalStrings.current
    val copy = s.quizHistory
    SheetOverlay(state.quiz != null, copy.title, subtitle = state.quiz?.title,
        icon = Icons.Outlined.History, onDismiss = vm::close) {
        LazyColumn(Modifier.weight(1f).fillMaxWidth().testTag("quiz-history-list"),
            contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            item("hint") { Text(copy.hint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary) }
            when {
                state.loading -> item("loading") { SkeletonList(2) }
                state.error != null -> item("error") {
                    ErrorBanner(state.error)
                    GlassGhostButton(s.actionRetry, vm::refresh, icon = Icons.Outlined.Refresh)
                }
                else -> {
                    item("refresh") { GlassGhostButton(copy.refresh, vm::refresh, icon = Icons.Outlined.Refresh,
                        modifier = Modifier.testTag("quiz-history-refresh")) }
                    val best = state.best
                    if (best == null) item("empty") { EmptyState(copy.empty, icon = Icons.Outlined.History) }
                    else item("best") {
                        ContentCard(Modifier.testTag("quiz-history-best")) {
                            MetadataRow(Icons.Outlined.EmojiEvents, copy.best)
                            QuizScoreLine(best)
                            Text(copy.count(state.attempts.size), style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        }
                    }
                    itemsIndexed(state.attempts, key = { _, attempt -> "attempt:${attempt.attemptId}" }) { index, attempt ->
                        val expanded = state.expandedId == attempt.attemptId
                        ContentCard(Modifier.testTag("quiz-history-attempt:${attempt.attemptId}")) {
                            Text(copy.attempt(index + 1), style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                            MetadataRow(Icons.Outlined.Schedule, DateFormat.localDateTime(attempt.submittedAt))
                            QuizScoreLine(attempt)
                            if (attempt.answers.isEmpty()) {
                                Text(copy.feedbackUnavailable, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted,
                                    modifier = Modifier.testTag("quiz-history-feedback-hidden:${attempt.attemptId}"))
                            } else {
                                GlassGhostButton(if (expanded) copy.hideDetails else copy.viewDetails, { vm.toggle(attempt.attemptId) },
                                    icon = if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                                    modifier = Modifier.testTag("quiz-history-toggle:${attempt.attemptId}").semantics {
                                        stateDescription = if (expanded) s.accessibilityExpanded else s.accessibilityCollapsed
                                    })
                                if (expanded) attempt.answers.forEach { answer ->
                                    QuizAnswerFeedback(answer, Modifier.testTag("quiz-history-answer:${attempt.attemptId}:${answer.questionId}"))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun QuizScoreLine(result: AttemptResult) {
    val s = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(s.quizScoreFormat(result.score.displayPoints(), result.maxScore.displayPoints()),
            style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
        Text(if (result.maxScore > 0) "${result.percentage.displayPoints()}%" else "—",
            style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
    }
}

@Composable
internal fun QuizAnswerFeedback(answer: AttemptAnswerResult, modifier: Modifier = Modifier) {
    val s = LocalStrings.current
    ContentCard(modifier) {
        Text(answer.questionText, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
        StatusChip(if (answer.isCorrect) s.quizAnswerCorrect else s.quizAnswerIncorrect,
            if (answer.isCorrect) ChipTone.Success else ChipTone.Danger)
        Text(s.quizPointsFormat(answer.earnedPoints.displayPoints(), answer.points),
            style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        answer.explanation?.takeIf(String::isNotBlank)?.let {
            Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
    }
}
