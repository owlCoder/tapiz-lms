package rs.tapizlms.app.ui.assistant.subjects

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
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.AvailableStudent
import rs.tapizlms.app.data.model.EnrolledStudent
import rs.tapizlms.app.data.repository.AssistantSubjectsRepository
import javax.inject.Inject

data class StudentsUiState(
    val loading: Boolean = true,
    val error: String? = null,
    val message: String? = null,
    val busy: Boolean = false,
    // ── Upisani (enrolled) ────────────────────────────────────────────────────
    val enrolled: List<EnrolledStudent> = emptyList(),
    val enrolledQuery: String = "",
    // ── Dostupni (available to enrol) ─────────────────────────────────────────
    val availableQuery: String = "",
    val availableLoading: Boolean = false,
    val available: List<AvailableStudent> = emptyList(),
    val availableTotal: Int = 0,
) {
    fun filteredEnrolled(): List<EnrolledStudent> =
        if (enrolledQuery.isBlank()) enrolled
        else enrolled.filter {
            it.student.fullName.contains(enrolledQuery, true) ||
                it.student.indexNumber.toString().contains(enrolledQuery)
        }
}

/**
 * Roster management for one subject — the assistant twin of the web enrollment
 * page: two tabs (Upisani / Dostupni). Enrolled is loaded + filtered client-side;
 * available is a debounced server search (paged). Enroll/unenroll refresh both.
 */
@HiltViewModel
class AssistantStudentsViewModel @Inject constructor(
    private val repo: AssistantSubjectsRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(StudentsUiState())
    val state: StateFlow<StudentsUiState> = _state.asStateFlow()

    private var subjectId = 0
    private var searchJob: Job? = null

    fun bind(id: Int) {
        if (subjectId == id && !_state.value.loading) return
        subjectId = id
        load()
        searchAvailable("")
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.enrolledStudents(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, enrolled = r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    fun consumeMessage() = _state.update { it.copy(message = null) }
    fun setEnrolledQuery(q: String) = _state.update { it.copy(enrolledQuery = q) }

    fun setAvailableQuery(q: String) {
        _state.update { it.copy(availableQuery = q) }
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            delay(300)
            searchAvailable(q)
        }
    }

    private fun searchAvailable(q: String) {
        _state.update { it.copy(availableLoading = true) }
        viewModelScope.launch {
            when (val r = repo.availableStudents(subjectId, q)) {
                is Outcome.Success -> _state.update { it.copy(availableLoading = false, available = r.data.data, availableTotal = r.data.total) }
                is Outcome.Failure -> _state.update { it.copy(availableLoading = false, error = r.message) }
            }
        }
    }

    fun enroll(studentId: Int) = mutate("Student upisan") {
        repo.enroll(subjectId, studentId).also { if (it is Outcome.Success) refreshBoth() }
    }

    fun unenroll(studentId: Int) = mutate("Student otpisan") {
        repo.unenroll(subjectId, studentId).also { if (it is Outcome.Success) refreshBoth() }
    }

    private suspend fun refreshBoth() {
        (repo.enrolledStudents(subjectId) as? Outcome.Success)?.let { ok -> _state.update { it.copy(enrolled = ok.data) } }
        searchAvailable(_state.value.availableQuery)
    }

    private fun mutate(successText: String, block: suspend () -> Outcome<*>) {
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val r = block()) {
                is Outcome.Success -> _state.update { it.copy(busy = false, message = successText) }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
            }
        }
    }
}
