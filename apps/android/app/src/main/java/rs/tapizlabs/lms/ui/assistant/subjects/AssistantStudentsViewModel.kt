package rs.tapizlabs.lms.ui.assistant.subjects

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
import rs.tapizlabs.lms.data.model.AssistantScoreSheet
import rs.tapizlabs.lms.data.model.AvailableStudent
import rs.tapizlabs.lms.data.model.EnrolledStudent
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.data.repository.AssistantReadRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

/** One subject sheet's contribution to a single student's points. */
data class StudentSheetScore(
    val sheetId: Int,
    val sheetName: String,
    val columns: List<rs.tapizlabs.lms.data.model.ScoreColumn>,
    val row: rs.tapizlabs.lms.data.model.AssistantScoreRow?,
    val isLocked: Boolean = false,
)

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
    val availablePage: Int = 1,
    val availableHasMore: Boolean = false,
    val availableLoadingMore: Boolean = false,
    // ── Per-student Poeni overlay (merged from the old standalone Poeni route) ──
    /** The student whose points are shown in the overlay, or null when closed. */
    val scoresStudent: StudentRef? = null,
    val scoresLoading: Boolean = false,
    val scoresSavingSheetId: Int? = null,
    val scoresError: String? = null,
    /** This student's row from each subject sheet (sheet + its columns + the row). */
    val studentScores: List<StudentSheetScore> = emptyList(),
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
        _state.update { it.copy(availableLoading = true, available = emptyList(), availablePage = 1, availableHasMore = false) }
        viewModelScope.launch {
            when (val r = repo.availableStudents(subjectId, q, page = 1)) {
                is Outcome.Success -> _state.update {
                    it.copy(
                        availableLoading = false,
                        available = r.data.data,
                        availableTotal = r.data.total,
                        availablePage = r.data.page,
                        availableHasMore = r.data.page < r.data.totalPages,
                    )
                }
                is Outcome.Failure -> _state.update { it.copy(availableLoading = false, error = r.message) }
            }
        }
    }

    fun loadMoreAvailable() {
        val s = _state.value
        if (!s.availableHasMore || s.availableLoadingMore) return
        val nextPage = s.availablePage + 1
        _state.update { it.copy(availableLoadingMore = true) }
        viewModelScope.launch {
            when (val r = repo.availableStudents(subjectId, s.availableQuery, page = nextPage)) {
                is Outcome.Success -> _state.update {
                    it.copy(
                        availableLoadingMore = false,
                        available = it.available + r.data.data,
                        availableTotal = r.data.total,
                        availablePage = r.data.page,
                        availableHasMore = r.data.page < r.data.totalPages,
                    )
                }
                is Outcome.Failure -> _state.update { it.copy(availableLoadingMore = false, error = r.message) }
            }
        }
    }

    fun enroll(studentId: Int) = mutate(CurrentStrings.value.assistantStudentEnrolledToast) {
        repo.enroll(subjectId, studentId).also { if (it is Outcome.Success) refreshBoth() }
    }

    fun unenroll(studentId: Int) = mutate(CurrentStrings.value.assistantStudentUnenrolledToast) {
        repo.unenroll(subjectId, studentId).also { if (it is Outcome.Success) refreshBoth() }
    }

    private suspend fun refreshBoth() {
        (repo.enrolledStudents(subjectId) as? Outcome.Success)?.let { ok -> _state.update { it.copy(enrolled = ok.data) } }
        searchAvailable(_state.value.availableQuery)
    }

    // ── Per-student Poeni overlay ─────────────────────────────────────────────
    private var scoreSheetsCache: List<AssistantScoreSheet>? = null

    /**
     * Opens the points overlay for one student: loads each subject sheet and pulls
     * that student's row from it, so the assistant sees all the student's points
     * in one place without first picking a sheet and re-searching.
     */
    fun openStudentScores(student: StudentRef) {
        _state.update { it.copy(scoresStudent = student, scoresLoading = true, scoresError = null, studentScores = emptyList()) }
        viewModelScope.launch {
            val sheets = scoreSheetsCache ?: when (val r = scoresRepo.scoreSheets(subjectId)) {
                is Outcome.Success -> r.data.also { scoreSheetsCache = it }
                is Outcome.Failure -> {
                    _state.update { it.copy(scoresLoading = false, error = r.message) }
                    return@launch
                }
            }
            val perSheet = sheets.map { sheet ->
                val view = (scoresRepo.scoreSheet(sheet.id) as? Outcome.Success)?.data
                StudentSheetScore(
                    sheetId = sheet.id,
                    sheetName = sheet.name,
                    columns = view?.columns.orEmpty(),
                    row = view?.rows?.firstOrNull { it.studentId == student.id },
                    isLocked = view?.isLocked == true,
                )
            }
            // Only sheets that actually contain this student.
            _state.update { it.copy(scoresLoading = false, studentScores = perSheet.filter { s -> s.row != null }) }
        }
    }


    fun saveStudentScores(sheetId: Int, values: Map<Int, String>) {
        val score = _state.value.studentScores.firstOrNull { it.sheetId == sheetId } ?: return
        val rowId = score.row?.id ?: return
        val editableIds = score.columns.filterNot { it.type.equals("formula", true) }.map { it.id }.toSet()
        val changed = values
            .filterKeys { it in editableIds }
            .filter { (columnId, value) -> value.trim() != score.row.computedCells[columnId].orEmpty().trim() }
            .mapValues { it.value.trim() }
        if (score.isLocked || changed.isEmpty()) return

        _state.update { it.copy(scoresSavingSheetId = sheetId, scoresError = null) }
        viewModelScope.launch {
            when (val result = scoresRepo.setScoreCells(sheetId, rowId, changed)) {
                is Outcome.Failure -> _state.update { it.copy(scoresSavingSheetId = null, scoresError = result.message) }
                is Outcome.Success -> {
                    val refreshed = (scoresRepo.scoreSheet(sheetId) as? Outcome.Success)?.data
                    _state.update { current ->
                        current.copy(
                            scoresSavingSheetId = null,
                            message = CurrentStrings.value.assistantScoresSavedToast,
                            studentScores = current.studentScores.map { item ->
                                if (item.sheetId != sheetId || refreshed == null) item
                                else item.copy(
                                    columns = refreshed.columns,
                                    row = refreshed.rows.firstOrNull { it.studentId == current.scoresStudent?.id },
                                    isLocked = refreshed.isLocked,
                                )
                            },
                        )
                    }
                }
            }
        }
    }

    fun closeStudentScores() = _state.update { it.copy(scoresStudent = null, studentScores = emptyList(), scoresError = null) }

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
