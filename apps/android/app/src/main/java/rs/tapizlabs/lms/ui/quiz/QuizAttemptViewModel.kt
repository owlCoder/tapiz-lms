package rs.tapizlabs.lms.ui.quiz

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
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.AttemptQuestion
import rs.tapizlabs.lms.data.model.AttemptResult
import rs.tapizlabs.lms.data.repository.QuizRepository
import java.time.Instant
import java.time.OffsetDateTime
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
    // Countdown — null for untimed quizzes (no expiresAt). Recomputed from the
    // server deadline each tick so it stays drift-safe across pauses/process gaps.
    val totalSeconds: Long? = null,
    val remainingSeconds: Long? = null,
) {
    val answeredCount: Int get() = answers.count { it.value.isNotEmpty() }
}

/**
 * Drives one quiz attempt: start → answer (with debounced draft autosave + a
 * crash-safe local mirror) → submit → result. Owns the attempt lifecycle and the
 * countdown timer; auto-submits when the server deadline elapses.
 */
@HiltViewModel
class QuizAttemptViewModel @Inject constructor(
    private val repo: QuizRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(QuizAttemptUiState())
    val state: StateFlow<QuizAttemptUiState> = _state.asStateFlow()

    private var draftJob: Job? = null
    private var timerJob: Job? = null

    /** Absolute deadline (epoch millis) parsed from `expiresAt`, null when untimed. */
    private var deadlineMillis: Long? = null

    fun start(quizId: Int) {
        if (_state.value.attemptId != 0 || _state.value.starting) return
        _state.update { it.copy(loading = true, starting = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.startAttempt(quizId)) {
                is Outcome.Success -> {
                    val attemptId = r.data.attemptId
                    // Merge server draft with the local crash-resume mirror. We take the
                    // union of question ids; on a per-question conflict the server wins
                    // (it's authoritative and already debounce-persisted). The local
                    // mirror only fills gaps the last server save hadn't captured yet.
                    val serverAnswers = r.data.draftAnswers.mapKeys { e -> e.key.toIntOrNull() ?: -1 }
                        .filterKeys { k -> k >= 0 }
                    val localAnswers = repo.loadLocalDraft(attemptId)
                    val merged = (localAnswers + serverAnswers)

                    deadlineMillis = parseEpochMillis(r.data.expiresAt)
                    _state.update {
                        it.copy(
                            loading = false, starting = false,
                            attemptId = attemptId,
                            title = r.data.title,
                            questions = r.data.questions,
                            answers = merged,
                        )
                    }
                    startTimer()
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, starting = false, error = r.message) }
            }
        }
    }

    /** Toggle an option for a question (single/truefalse replace; multiple toggles). */
    fun selectOption(question: AttemptQuestion, optionId: Int) {
        lateinit var nextAnswers: Map<Int, List<Int>>
        _state.update { s ->
            val current = s.answers[question.id].orEmpty()
            val next = when (question.type) {
                "multiple" -> if (optionId in current) current - optionId else current + optionId
                else -> listOf(optionId)
            }
            nextAnswers = s.answers + (question.id to next)
            s.copy(answers = nextAnswers)
        }
        // Crash-safe local mirror written immediately (survives a crash before the
        // 1.5s server autosave), then the debounced server save.
        val attemptId = _state.value.attemptId
        viewModelScope.launch { repo.saveLocalDraft(attemptId, nextAnswers) }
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

    /** Ticks once a second, recomputing remaining from the absolute deadline. */
    private fun startTimer() {
        val deadline = deadlineMillis ?: return
        // Total is the full window at the moment we start observing (used by the UI
        // for relative urgency); remaining is always recomputed from the deadline.
        val total = ((deadline - System.currentTimeMillis()) / 1000).coerceAtLeast(0)
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (true) {
                val remaining = ((deadline - System.currentTimeMillis()) / 1000).coerceAtLeast(0)
                _state.update { it.copy(remainingSeconds = remaining, totalSeconds = total) }
                if (remaining <= 0L) {
                    submit() // guarded against double-submit
                    break
                }
                delay(1000)
            }
        }
    }

    fun submit() {
        val s = _state.value
        if (s.submitting || s.result != null || s.attemptId == 0) return
        timerJob?.cancel()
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

    override fun onCleared() {
        timerJob?.cancel()
        draftJob?.cancel()
        super.onCleared()
    }

    /**
     * Parses an ISO date-time deadline into epoch millis. Handles the `Z` instant
     * form the API normally returns and any explicit-offset form; returns null for
     * blank/unparseable input so the attempt is treated as untimed.
     */
    private fun parseEpochMillis(iso: String?): Long? {
        val t = iso?.takeIf { it.isNotBlank() } ?: return null
        return runCatching { Instant.parse(t).toEpochMilli() }.getOrNull()
            ?: runCatching { OffsetDateTime.parse(t).toInstant().toEpochMilli() }.getOrNull()
    }
}
