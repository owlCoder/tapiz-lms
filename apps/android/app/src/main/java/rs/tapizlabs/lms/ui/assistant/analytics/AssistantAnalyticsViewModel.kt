package rs.tapizlabs.lms.ui.assistant.analytics

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.AttendanceStats
import rs.tapizlabs.lms.data.repository.AssistantAttendanceRepository
import javax.inject.Inject

data class AnalyticsUiState(
    val loading: Boolean = true,
    val locked: Boolean = false,    // plan doesn't include 'analytics' (403)
    val error: String? = null,
    val stats: AttendanceStats? = null,
)

/** Read-only attendance analytics for one subject (gated 'analytics'). */
@HiltViewModel
class AssistantAnalyticsViewModel @Inject constructor(
    private val repo: AssistantAttendanceRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AnalyticsUiState())
    val state: StateFlow<AnalyticsUiState> = _state.asStateFlow()

    private var subjectId = 0

    fun bind(id: Int) {
        if (subjectId == id && !_state.value.loading) return
        subjectId = id
        load()
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null, locked = false) }
        viewModelScope.launch {
            when (val r = repo.stats(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, stats = r.data) }
                is Outcome.Failure ->
                    if (r.isFeatureLocked) _state.update { it.copy(loading = false, locked = true) }
                    else _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }
}
