package rs.tapizlms.app.ui.assistant.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.QrSession
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.repository.AssistantAttendanceRepository
import rs.tapizlms.app.data.repository.AssistantSubjectsRepository
import javax.inject.Inject

data class AssistantSubjectsUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val active: List<Subject> = emptyList(),
    val archived: List<Subject> = emptyList(),
    val error: String? = null,
    // ── "Kreiraj QR" quick-create overlay (dashboard shortcut) ────────────────
    val qrCreateOpen: Boolean = false,
    val qrCreating: Boolean = false,
    /** The freshly-generated QR to display, or null while picking/closed. */
    val createdQr: QrSession? = null,
)

/**
 * The assistant's subjects list (active + archived tabs). Both lists load up
 * front so the tab badges show real counts; the archived list failing is
 * best-effort and never hides the active list.
 */
@HiltViewModel
class AssistantSubjectsViewModel @Inject constructor(
    private val repo: AssistantSubjectsRepository,
    private val attendanceRepo: AssistantAttendanceRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantSubjectsUiState())
    val state: StateFlow<AssistantSubjectsUiState> = _state.asStateFlow()

    init { load() }

    // ── "Kreiraj QR" quick-create (dashboard) ─────────────────────────────────
    fun openQrCreate() = _state.update { it.copy(qrCreateOpen = true, createdQr = null) }
    fun closeQrCreate() = _state.update { it.copy(qrCreateOpen = false, createdQr = null, qrCreating = false) }

    /** Generates a session QR for the chosen subject and shows it in the overlay. */
    fun createQr(subjectId: Int, sessionNumber: Int?, sessionType: String?) {
        _state.update { it.copy(qrCreating = true, error = null) }
        viewModelScope.launch {
            when (val r = attendanceRepo.generateSession(subjectId, sessionNumber, sessionType)) {
                is Outcome.Success -> _state.update { it.copy(qrCreating = false, createdQr = r.data) }
                is Outcome.Failure -> _state.update { it.copy(qrCreating = false, error = r.message) }
            }
        }
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.clearCache()
            fetch()
        }
    }

    private suspend fun fetch() {
        when (val r = repo.subjects(archived = false)) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, active = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
        (repo.subjects(archived = true) as? Outcome.Success)?.let { ok ->
            _state.update { it.copy(archived = ok.data) }
        }
    }
}
