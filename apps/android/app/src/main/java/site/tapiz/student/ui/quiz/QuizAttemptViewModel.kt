package site.tapiz.student.ui.quiz

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.AttemptQuestion
import site.tapiz.student.data.model.AttemptResult
import site.tapiz.student.data.repository.QuizRepository
import javax.inject.Inject

data class QuizAttemptUiState(
    val loading: Boolean = true,
    val starting: Boolean = false,
    val error: String? = null,
    val title: String = "",
    val attemptId: Int = 0,
    val questions: List<AttemptQuestion> = emptyList(),
    // questionId -> selected option ids
    val answers: Map<Int, List<Int>> = emptyMap(),
    val submitting: Boolean = false,
    val result: AttemptResult? = null,
) {
    val answeredCount: Int get() = answers.count { it.value.isNotEmpty() }
}

/**
 * Drives one quiz attempt: start → answer (with debounced draft autosave) →
 * submit → result. Single responsibility — owns only the attempt lifecycle.
 */
@HiltViewModel
class QuizAttemptViewModel @Inject constructor(
    private val repo: QuizRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(QuizAttemptUiState())
    val state: StateFlow<QuizAttemptUiState> = _state.asStateFlow()

    private var draftJob: Job? = null

    fun start(quizId: Int) {
        if (_state.value.attemptId != 0 || _state.value.starting) return
        _state.update { it.copy(loading = true, starting = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.startAttempt(quizId)) {
                is Outcome.Success -> _state.update {
                    it.copy(
                        loading = false, starting = false,
                        attemptId = r.data.attemptId,
                        title = r.data.title,
                        questions = r.data.questions,
                        // Resume any saved draft answers.
                        answers = r.data.draftAnswers.mapKeys { e -> e.key.toIntOrNull() ?: -1 }
                            .filterKeys { k -> k >= 0 },
                    )
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, starting = false, error = r.message) }
            }
        }
    }

    /** Toggle an option for a question (single/truefalse replace; multiple toggles). */
    fun selectOption(question: AttemptQuestion, optionId: Int) {
        _state.update { s ->
            val current = s.answers[question.id].orEmpty()
            val next = when (question.type) {
                "multiple" -> if (optionId in current) current - optionId else current + optionId
                else -> listOf(optionId)
            }
            s.copy(answers = s.answers + (question.id to next))
        }
        scheduleDraftSave()
    }

    /** Debounced autosave so we don't hit the API on every tap. */
    private fun scheduleDraftSave() {
        draftJob?.cancel()
        draftJob = viewModelScope.launch {
            delay(1500)
            val s = _state.value
            if (s.attemptId != 0 && s.result == null) repo.saveDraft(s.attemptId, s.answers)
        }
    }

    fun submit() {
        val s = _state.value
        if (s.submitting || s.attemptId == 0) return
        _state.update { it.copy(submitting = true, error = null) }
        viewModelScope.launch {
            draftJob?.cancel()
            when (val r = repo.submit(s.attemptId, s.answers)) {
                is Outcome.Success -> _state.update { it.copy(submitting = false, result = r.data) }
                is Outcome.Failure -> _state.update { it.copy(submitting = false, error = r.message) }
            }
        }
    }

    fun clearError() = _state.update { it.copy(error = null) }
}
