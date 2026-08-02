package rs.tapizlabs.lms.ui.assistant.timetable

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import java.time.LocalDate
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.JwtClaims
import rs.tapizlabs.lms.data.local.AssistantTimetableSelection
import rs.tapizlabs.lms.data.local.AssistantTimetableSelectionStore
import rs.tapizlabs.lms.data.local.TokenStore
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeInput
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeRequest
import rs.tapizlabs.lms.data.model.AssistantTimetableEntry
import rs.tapizlabs.lms.data.model.AssistantTimetableRules
import rs.tapizlabs.lms.data.model.StudyProgram
import rs.tapizlabs.lms.data.repository.InstitutionRepository
import rs.tapizlabs.lms.data.repository.AssistantTimetableRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AssistantTimetableUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val academicYear: String = "",
    val programs: List<StudyProgram> = emptyList(),
    val selectedProgramId: Int? = null,
    val semester: Int = 1,
    val selectionOpen: Boolean = false,
    val selectionLoading: Boolean = false,
    val entries: List<AssistantTimetableEntry> = emptyList(),
    val requests: List<AssistantTimetableChangeRequest> = emptyList(),
    val error: String? = null,
    val selectedEntry: AssistantTimetableEntry? = null,
    val requestOpen: Boolean = false,
    val busy: Boolean = false,
    val message: String? = null,
)

object AssistantTimetableChangeTypes {
    const val TIME = "change_time"
    const val ROOM = "change_room"
    const val CANCEL = "cancel_entry"
    const val OTHER = "other"
}

@HiltViewModel
class AssistantTimetableViewModel @Inject constructor(
    private val repo: AssistantTimetableRepository,
    private val institutionRepo: InstitutionRepository,
    private val tokenStore: TokenStore,
    private val selectionStore: AssistantTimetableSelectionStore,
) : ViewModel() {
    private val _state = MutableStateFlow(AssistantTimetableUiState(academicYear = currentAcademicYear()))
    val state: StateFlow<AssistantTimetableUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val saved = selectionStore.read()
            val year = saved.academicYear ?: currentAcademicYear()
            _state.update {
                it.copy(
                    academicYear = year,
                    selectedProgramId = saved.studyProgramId,
                    semester = saved.semester,
                )
            }
            loadPrograms()
            fetch(year, force = false)
        }
    }

    fun selectYear(year: String) {
        if (year == _state.value.academicYear) return
        _state.update { it.copy(academicYear = year, loading = true, error = null) }
        viewModelScope.launch { selectionStore.save(currentSelection().copy(academicYear = year)); fetch(year, force = false) }
    }

    fun openSelection() {
        _state.update { it.copy(selectionOpen = true, error = null) }
        if (_state.value.programs.isEmpty()) viewModelScope.launch { loadPrograms() }
    }

    fun closeSelection() = _state.update { it.copy(selectionOpen = false) }

    fun selectProgram(program: StudyProgram) = _state.update { it.copy(selectedProgramId = program.id) }

    fun selectSemester(semester: Int) {
        if (semester in 1..8) _state.update { it.copy(semester = semester) }
    }

    fun applySelection() {
        val current = _state.value
        val programId = current.selectedProgramId ?: return
        viewModelScope.launch {
            selectionStore.save(AssistantTimetableSelection(programId, current.semester, current.academicYear))
            _state.update { it.copy(selectionOpen = false, loading = true, error = null) }
            fetch(current.academicYear, force = false)
        }
    }

    fun showCurrentSchedule() {
        val year = _state.value.academicYear
        viewModelScope.launch {
            selectionStore.save(AssistantTimetableSelection(academicYear = year, semester = _state.value.semester))
            _state.update { it.copy(selectedProgramId = null, selectionOpen = false, loading = true, error = null) }
            fetch(year, force = false)
        }
    }

    private suspend fun loadPrograms() {
        val facultyId = JwtClaims.decode(tokenStore.current()).facultyId
        if (facultyId == null) {
            _state.update { it.copy(selectedProgramId = null) }
            return
        }
        _state.update { it.copy(selectionLoading = true) }
        when (val result = institutionRepo.studyPrograms(facultyId)) {
            is Outcome.Success -> _state.update { current ->
                current.copy(
                    programs = result.data,
                    selectedProgramId = current.selectedProgramId?.takeIf { id -> result.data.any { it.id == id } },
                    selectionLoading = false,
                )
            }
            is Outcome.Failure -> _state.update { it.copy(selectedProgramId = null, selectionLoading = false, error = result.message) }
        }
    }

    private fun currentSelection() = AssistantTimetableSelection(
        studyProgramId = _state.value.selectedProgramId,
        semester = _state.value.semester,
        academicYear = _state.value.academicYear,
    )

    private suspend fun fetchSelected(year: String, force: Boolean): Outcome<List<AssistantTimetableEntry>> {
        val current = _state.value
        val programId = current.selectedProgramId
        return if (programId == null) {
            if (force) repo.refreshCurrent(year) else repo.current(year)
        } else {
            if (force) repo.refreshForProgram(programId, current.semester, year)
            else repo.forProgram(programId, current.semester, year)
        }
    }

    fun refresh() {
        val year = _state.value.academicYear
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch(year, force = true) }
    }

    fun openDetails(entry: AssistantTimetableEntry) = _state.update { it.copy(selectedEntry = entry) }
    fun closeDetails() = _state.update { it.copy(selectedEntry = null) }
    fun openRequest() = _state.update { it.copy(requestOpen = true, error = null) }
    fun closeRequest() = _state.update { it.copy(requestOpen = false, error = null) }
    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun submit(input: AssistantTimetableChangeInput) {
        if (_state.value.busy) return
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val result = repo.submitChangeRequest(input)) {
                is Outcome.Success -> {
                    _state.update { it.copy(busy = false, requestOpen = false, message = CurrentStrings.value.assistantTimetableSubmittedToast) }
                    loadRequests()
                }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = result.message) }
            }
        }
    }

    private suspend fun fetch(year: String, force: Boolean) {
        val (entryResult, requestResult) = coroutineScope {
            val entries = async { fetchSelected(year, force) }
            val requests = async { if (force) repo.refreshChangeRequests() else repo.myChangeRequests() }
            entries.await() to requests.await()
        }
        _state.update { current ->
            current.copy(
                loading = false,
                refreshing = false,
                entries = (entryResult as? Outcome.Success)?.data ?: current.entries,
                requests = (requestResult as? Outcome.Success)?.data ?: current.requests,
                error = listOfNotNull(
                    (entryResult as? Outcome.Failure)?.message,
                    (requestResult as? Outcome.Failure)?.message,
                ).firstOrNull(),
            )
        }
    }

    private suspend fun loadRequests() {
        when (val result = repo.refreshChangeRequests()) {
            is Outcome.Success -> _state.update { it.copy(requests = result.data) }
            is Outcome.Failure -> Unit
        }
    }
}

fun currentAcademicYear(date: LocalDate = LocalDate.now()): String =
    AssistantTimetableRules.academicYear(date.year, date.monthValue)
