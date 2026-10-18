package rs.tapizlabs.lms.ui.agenda

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.WeekItem
import rs.tapizlabs.lms.data.repository.AgendaRepository
import javax.inject.Inject

data class WeekUiState(val loading: Boolean = true, val refreshing: Boolean = false, val items: List<WeekItem> = emptyList(), val error: String? = null)
@HiltViewModel
class WeekViewModel @Inject constructor(private val repo: AgendaRepository) : ViewModel() {
    private val _state = MutableStateFlow(WeekUiState())
    val state = _state.asStateFlow()
    private var job: Job? = null
    init { load() }
    fun load(refresh: Boolean = false) {
        if (job?.isActive == true) return
        _state.update { it.copy(refreshing = refresh, error = null) }
        job = viewModelScope.launch {
            when (val result = repo.week(refresh)) {
                is Outcome.Success -> _state.value = WeekUiState(loading = false, items = result.data)
                is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = result.message) }
            }
        }
    }
}
