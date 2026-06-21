package rs.tapizlms.app.ui.assistant.scores

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.AssistantScoreSheet
import rs.tapizlms.app.data.model.AssistantSheetView
import rs.tapizlms.app.data.repository.AssistantReadRepository
import javax.inject.Inject

data class AssistantScoresUiState(
    val loading: Boolean = true,
    val error: String? = null,
    val sheets: List<AssistantScoreSheet> = emptyList(),
    val sheetLoading: Boolean = false,
    val openSheet: AssistantSheetView? = null,
    val query: String = "",
)

/**
 * Read-only score sheets for one subject. Lists the subject's sheets; opening one
 * loads its per-student rows (computed cells) for the mobile card view. There's
 * no grid edit — heavy editing stays web-only.
 */
@HiltViewModel
class AssistantScoresViewModel @Inject constructor(
    private val repo: AssistantReadRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantScoresUiState())
    val state: StateFlow<AssistantScoresUiState> = _state.asStateFlow()

    private var subjectId = 0

    fun bind(id: Int) {
        if (subjectId == id && !_state.value.loading) return
        subjectId = id
        load()
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.scoreSheets(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, sheets = r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    fun openSheet(sheetId: Int) {
        _state.update { it.copy(sheetLoading = true, query = "") }
        viewModelScope.launch {
            when (val r = repo.scoreSheet(sheetId)) {
                is Outcome.Success -> _state.update { it.copy(sheetLoading = false, openSheet = r.data) }
                is Outcome.Failure -> _state.update { it.copy(sheetLoading = false, error = r.message) }
            }
        }
    }

    fun closeSheet() = _state.update { it.copy(openSheet = null, query = "") }

    fun setQuery(q: String) = _state.update { it.copy(query = q) }
}
