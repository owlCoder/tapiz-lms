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
import rs.tapizlms.app.data.model.AssistantScoreSheet
import rs.tapizlms.app.data.model.AssistantSheetView
import rs.tapizlms.app.data.model.AvailableStudent
import rs.tapizlms.app.data.model.EnrolledStudent
import rs.tapizlms.app.data.repository.AssistantReadRepository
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
    /** Active enrollment-year filter chip, or null for "Sve godine". */
    val yearFilter: Int? = null,
    // ── Dostupni (available to enrol) ─────────────────────────────────────────
    val availableQuery: String = "",
    val availableLoading: Boolean = false,
    val available: List<AvailableStudent> = emptyList(),
    val availableTotal: Int = 0,
    // ── Poeni overlay (merged from the old standalone Poeni route) ────────────
    val scoresOpen: Boolean = false,
    val scoresLoading: Boolean = false,
    val scoreSheets: List<AssistantScoreSheet> = emptyList(),
    val openSheet: AssistantSheetView? = null,
    val sheetLoading: Boolean = false,
    val scoresQuery: String = "",
) {
    /** Distinct enrollment years present in the roster, descending (newest first). */
    fun enrollmentYears(): List<Int> =
        enrolled.map { it.student.enrollmentYear }.filter { it > 0 }.distinct().sortedDescending()

    /** Enrolled, year-filtered + text-filtered, sorted by index number ascending. */
    fun filteredEnrolled(): List<EnrolledStudent> =
        enrolled
            .asSequence()
            .filter { yearFilter == null || it.student.enrollmentYear == yearFilter }
            .filter {
                enrolledQuery.isBlank() ||
                    it.student.fullName.contains(enrolledQuery, true) ||
                    it.student.indexNumber.toString().contains(enrolledQuery)
            }
            .sortedBy { it.student.indexNumber }
            .toList()
}

/**
 * Roster management for one subject — the assistant twin of the web enrollment
 * page: two tabs (Upisani / Dostupni). Enrolled is loaded + filtered client-side;
 * available is a debounced server search (paged). Enroll/unenroll refresh both.
 */
@HiltViewModel
class AssistantStudentsViewModel @Inject constructor(
    private val repo: AssistantSubjectsRepository,
    private val scoresRepo: AssistantReadRepository,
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
    /** Toggle the enrollment-year filter chip (tapping the active one clears it). */
    fun setYearFilter(year: Int?) = _state.update { it.copy(yearFilter = if (it.yearFilter == year) null else year) }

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

    // ── Poeni overlay ─────────────────────────────────────────────────────────
    /** Opens the scores overlay and lazily loads the subject's score sheets. */
    fun openScores() {
        _state.update { it.copy(scoresOpen = true) }
        if (_state.value.scoreSheets.isEmpty()) loadScoreSheets()
    }

    fun closeScores() = _state.update { it.copy(scoresOpen = false, openSheet = null, scoresQuery = "") }
    fun closeSheet() = _state.update { it.copy(openSheet = null, scoresQuery = "") }
    fun setScoresQuery(q: String) = _state.update { it.copy(scoresQuery = q) }

    private fun loadScoreSheets() {
        _state.update { it.copy(scoresLoading = true) }
        viewModelScope.launch {
            when (val r = scoresRepo.scoreSheets(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(scoresLoading = false, scoreSheets = r.data) }
                is Outcome.Failure -> _state.update { it.copy(scoresLoading = false, error = r.message) }
            }
        }
    }

    fun openSheet(sheetId: Int) {
        _state.update { it.copy(sheetLoading = true, scoresQuery = "") }
        viewModelScope.launch {
            when (val r = scoresRepo.scoreSheet(sheetId)) {
                is Outcome.Success -> _state.update { it.copy(sheetLoading = false, openSheet = r.data) }
                is Outcome.Failure -> _state.update { it.copy(sheetLoading = false, error = r.message) }
            }
        }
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
