package rs.tapizlms.app.ui.assistant.officehours

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.OfficeHoursBooking
import rs.tapizlms.app.data.model.OfficeHoursSlot
import rs.tapizlms.app.data.model.SlotFormInput
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.repository.AssistantSubjectsRepository
import rs.tapizlms.app.data.repository.OfficeHoursRepository
import javax.inject.Inject

data class AssistantOfficeHoursUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val slots: List<OfficeHoursSlot> = emptyList(),
    val subjects: List<Subject> = emptyList(),
    val error: String? = null,
    val busy: Boolean = false,
    val createOpen: Boolean = false,
    val editingSlot: OfficeHoursSlot? = null,
    val selectedSlotForBookings: OfficeHoursSlot? = null,
    val bookings: List<OfficeHoursBooking> = emptyList(),
    val bookingsLoading: Boolean = false,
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
        when (val r = repo.mySlots(upcoming = true)) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, slots = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
    }

    fun openCreate() = _state.update { it.copy(createOpen = true, editingSlot = null) }
    fun openEdit(slot: OfficeHoursSlot) = _state.update { it.copy(createOpen = true, editingSlot = slot) }
    fun closeCreate() = _state.update { it.copy(createOpen = false, editingSlot = null) }

    fun save(input: SlotFormInput) {
        val editing = _state.value.editingSlot
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            val result = if (editing != null) repo.updateSlot(editing.id, input) else repo.createSlot(input)
            when (result) {
                is Outcome.Success -> {
                    _state.update { it.copy(busy = false, createOpen = false, editingSlot = null) }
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
