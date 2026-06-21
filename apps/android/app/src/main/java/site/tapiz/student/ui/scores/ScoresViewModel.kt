package site.tapiz.student.ui.scores

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.StudentScoreSubject
import site.tapiz.student.data.model.StudentSheetView
import site.tapiz.student.data.repository.ScoreRepository
import javax.inject.Inject

data class ScoresUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val subjects: List<StudentScoreSubject> = emptyList(),
    val error: String? = null,
    /** Sheet id currently expanded inline, or null when all collapsed. */
    val expandedSheetId: Int? = null,
    /** Loaded sheet detail per sheet id (cached so re-expanding is instant). */
    val sheets: Map<Int, StudentSheetView> = emptyMap(),
    /** Sheet ids whose detail is being fetched, for per-card spinners. */
    val loadingSheetIds: Set<Int> = emptySet(),
)

/** Read-only "Moji poeni": subjects → score sheets → the student's own row. */
@HiltViewModel
class ScoresViewModel @Inject constructor(
    private val repo: ScoreRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(ScoresUiState())
    val state: StateFlow<ScoresUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun pullRefresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.invalidate()
            _state.update { it.copy(sheets = emptyMap()) }
            fetch()
        }
    }

    private suspend fun fetch() {
        when (val r = repo.subjects()) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, subjects = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
    }

    /** Toggle a sheet open/closed, lazily loading its detail the first time. */
    fun toggleSheet(sheetId: Int) {
        val current = _state.value
        if (current.expandedSheetId == sheetId) {
            _state.update { it.copy(expandedSheetId = null) }
            return
        }
        _state.update { it.copy(expandedSheetId = sheetId) }
        if (sheetId in current.sheets || sheetId in current.loadingSheetIds) return

        _state.update { it.copy(loadingSheetIds = it.loadingSheetIds + sheetId) }
        viewModelScope.launch {
            val detail = (repo.sheet(sheetId) as? Outcome.Success)?.data
            _state.update {
                it.copy(
                    loadingSheetIds = it.loadingSheetIds - sheetId,
                    sheets = if (detail != null) it.sheets + (sheetId to detail) else it.sheets,
                )
            }
        }
    }
}
