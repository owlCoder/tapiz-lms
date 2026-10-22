package rs.tapizlabs.lms.ui.quiz

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.AttemptResult
import rs.tapizlabs.lms.data.model.QuizSummary
import rs.tapizlabs.lms.data.repository.QuizHistoryReader
import javax.inject.Inject

data class QuizHistoryState(
    val quiz: QuizSummary? = null,
    val loading: Boolean = false,
    val error: String? = null,
    val attempts: List<AttemptResult> = emptyList(),
    val expandedId: Int? = null,
) {
    // Match the web's comparison using API-calculated percentages; retain the first tie.
    val best: AttemptResult? get() = attempts.maxByOrNull { it.percentage }
}

/** Load only the selected quiz, once per opening/refresh. Details arrive in the same response. */
@HiltViewModel
class QuizHistoryViewModel @Inject constructor(private val repo: QuizHistoryReader) : ViewModel() {
    private val _state = MutableStateFlow(QuizHistoryState())
    val state = _state.asStateFlow()
    private var loadJob: Job? = null

    fun open(quiz: QuizSummary) {
        loadJob?.cancel()
        _state.value = QuizHistoryState(quiz = quiz, loading = true)
        loadJob = viewModelScope.launch {
            when (val result = repo.myAttempts(quiz.id)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, attempts = result.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = result.message) }
            }
        }
    }
    fun refresh() { _state.value.quiz?.let(::open) }
    fun close() { loadJob?.cancel(); _state.value = QuizHistoryState() }
    fun toggle(attemptId: Int) {
        if (_state.value.attempts.none { it.attemptId == attemptId && it.answers.isNotEmpty() }) return
        _state.update { it.copy(expandedId = if (it.expandedId == attemptId) null else attemptId) }
    }
}
