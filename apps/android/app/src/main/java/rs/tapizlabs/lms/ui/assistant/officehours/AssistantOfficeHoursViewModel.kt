package rs.tapizlabs.lms.ui.assistant.officehours

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.OfficeHoursBooking
import rs.tapizlabs.lms.data.model.OfficeHoursSlot
import rs.tapizlabs.lms.data.model.SlotFormInput
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.data.repository.OfficeHoursRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AssistantOfficeHoursUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val showPast: Boolean = false,
    val slots: List<OfficeHoursSlot> = emptyList(),
    val subjects: List<Subject> = emptyList(),
    val error: String? = null,
    val busy: Boolean = false,
    val createOpen: Boolean = false,
    val editingSlot: OfficeHoursSlot? = null,
    val selectedSlotForBookings: OfficeHoursSlot? = null,
    val bookings: List<OfficeHoursBooking> = emptyList(),
    val bookingsLoading: Boolean = false,
    /** One-shot success message surfaced as a toast, then cleared. */
    val message: String? = null,
)

@HiltViewModel
class AssistantOfficeHoursViewModel @Inject constructor(
    private val repo: OfficeHoursRepository,
    private val subjectsRepo: AssistantSubjectsRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantOfficeHoursUiState())
    val state: StateFlow<AssistantOfficeHoursUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            (subjectsRepo.subjects(archived = false) as? Outcome.Success)?.let { ok ->
                _state.update { it.copy(subjects = ok.data) }
            }
            fetchSlots()
        }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetchSlots() }
    }

    private suspend fun fetchSlots() {
        when (val r = repo.mySlots(upcoming = !_state.value.showPast)) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, slots = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
    }

    fun selectTab(showPast: Boolean) {
        if (_state.value.showPast == showPast) return
        _state.update { it.copy(showPast = showPast, loading = true, error = null) }
        viewModelScope.launch { fetchSlots() }
    }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun openCreate() = _state.update { it.copy(createOpen = true, editingSlot = null, error = null) }
    fun openEdit(slot: OfficeHoursSlot) = _state.update { it.copy(createOpen = true, editingSlot = slot, error = null) }
    fun closeCreate() = _state.update { it.copy(createOpen = false, editingSlot = null, error = null) }

    fun save(input: SlotFormInput) {
        val editing = _state.value.editingSlot
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            val result = if (editing != null) repo.updateSlot(editing.id, input) else repo.createSlot(input)
            when (result) {
                is Outcome.Success -> {
                    _state.update {
                        it.copy(
                            busy = false, createOpen = false, editingSlot = null,
                            message = if (editing != null) CurrentStrings.value.assistantSlotEditedToast else CurrentStrings.value.assistantSlotCreatedToast,
                        )
                    }
                    fetchSlots()
                }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = result.message) }
            }
        }
    }

    fun delete(slot: OfficeHoursSlot) {
        _state.update { s -> s.copy(slots = s.slots.filterNot { it.id == slot.id }) }
        viewModelScope.launch {
            if (repo.deleteSlot(slot.id) is Outcome.Failure) fetchSlots()
            else _state.update { it.copy(message = CurrentStrings.value.assistantSlotDeletedToast) }
        }
    }

    fun openBookings(slot: OfficeHoursSlot) {
        _state.update { it.copy(selectedSlotForBookings = slot, bookings = emptyList(), bookingsLoading = true) }
        viewModelScope.launch {
            when (val r = repo.slotBookings(slot.id)) {
                is Outcome.Success -> _state.update { it.copy(bookingsLoading = false, bookings = r.data) }
                is Outcome.Failure -> _state.update { it.copy(bookingsLoading = false, error = r.message) }
            }
        }
    }

    fun closeBookings() = _state.update { it.copy(selectedSlotForBookings = null, bookings = emptyList()) }
}
