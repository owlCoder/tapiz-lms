package rs.tapizlabs.lms.ui.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.StudentFormQuestion
import rs.tapizlabs.lms.data.repository.FormRepository
import javax.inject.Inject

data class StudentFormUiState(
    val loading: Boolean = true,
    val title: String = "",
    val description: String? = null,
    val questions: List<StudentFormQuestion> = emptyList(),
    /** questionId → answer (every form answer is a single string). */
    val answers: Map<Int, String> = emptyMap(),
    /** Set when the student had already submitted — drives the read-only review. */
    val submittedAnswers: Map<Int, List<String>>? = null,
    val submitting: Boolean = false,
    val submitted: Boolean = false,
    val error: String? = null,
) {
    val isReadOnly: Boolean get() = submittedAnswers != null || submitted
    /** All required questions answered (only relevant while filling). */
    val canSubmit: Boolean
        get() = questions.filter { it.required }.all { !answers[it.id].isNullOrBlank() }
}

/**
 * Drives one student form: load (resolving any already-submitted response so the
 * sheet opens in read-only review) → answer → submit. Mirrors the quiz-attempt
 * single-StateFlow shape.
 */
@HiltViewModel
class StudentFormViewModel @Inject constructor(
    private val repo: FormRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(StudentFormUiState())
    val state: StateFlow<StudentFormUiState> = _state.asStateFlow()

    private var formId: Int = 0
    private var subjectId: Int = 0
    private var loaded = false

    fun load(formId: Int, subjectId: Int, alreadyResponded: Boolean) {
        if (loaded) return
        loaded = true
        this.formId = formId
        this.subjectId = subjectId
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val v = repo.formView(formId)) {
                is Outcome.Success -> {
                    val mine = if (alreadyResponded) {
                        (repo.myResponse(formId) as? Outcome.Success)?.data
                    } else null
                    val submitted = mine?.answers?.entries?.associate { (k, el) ->
                        (k.toIntOrNull() ?: -1) to answerToStrings(el)
                    }?.filterKeys { it >= 0 }
                    _state.update {
                        it.copy(
                            loading = false,
                            title = v.data.title,
                            description = v.data.description,
                            questions = v.data.questions,
                            submittedAnswers = submitted,
                        )
                    }
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = v.message) }
            }
        }
    }

    fun setAnswer(questionId: Int, value: String) =
        _state.update { it.copy(answers = it.answers + (questionId to value)) }

    fun submit(onDone: () -> Unit) {
        val s = _state.value
        if (s.submitting || s.isReadOnly) return
        _state.update { it.copy(submitting = true, error = null) }
        viewModelScope.launch {
            val wire = answersToWire(s.answers)
            when (val r = repo.submit(formId, subjectId, wire)) {
                is Outcome.Success -> { _state.update { it.copy(submitting = false, submitted = true) }; onDone() }
                is Outcome.Failure -> _state.update { it.copy(submitting = false, error = r.message) }
            }
        }
    }

    fun clearError() = _state.update { it.copy(error = null) }
}
