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
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeInput
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeRequest
import rs.tapizlabs.lms.data.model.AssistantTimetableEntry
import rs.tapizlabs.lms.data.model.AssistantTimetableRules
import rs.tapizlabs.lms.data.repository.AssistantTimetableRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AssistantTimetableUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val academicYear: String = "",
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
) : ViewModel() {
    private val _state = MutableStateFlow(
        AssistantTimetableUiState(academicYear = currentAcademicYear()),
    )
    val state: StateFlow<AssistantTimetableUiState> = _state.asStateFlow()

    init { load(currentAcademicYear()) }

    fun selectYear(year: String) {
        if (year == _state.value.academicYear) return
        _state.update { it.copy(academicYear = year, loading = true, error = null) }
        viewModelScope.launch { fetch(year, force = false) }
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

    private fun load(year: String) {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch(year, force = false) }
    }

    private suspend fun fetch(year: String, force: Boolean) {
        val (entryResult, requestResult) = coroutineScope {
            val entries = async { if (force) repo.refreshCurrent(year) else repo.current(year) }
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
