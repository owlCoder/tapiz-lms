package site.tapiz.student.ui.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.Subject
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

data class SubjectsUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val enrolled: List<Subject> = emptyList(),
    val browsable: List<Subject> = emptyList(),
    val error: String? = null,
)

@HiltViewModel
class SubjectsViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(SubjectsUiState())
    val state: StateFlow<SubjectsUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    /** Pull-to-refresh: bypass the cache and reload without the full skeleton. */
    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.invalidateSubjects()
            fetch()
        }
    }

    private suspend fun fetch() {
        when (val r = repo.enrolledSubjects()) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, enrolled = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
        // Browsable list is best-effort; failure here shouldn't hide enrolled.
        (repo.browsableSubjects() as? Outcome.Success)?.let { ok ->
            _state.update { it.copy(browsable = ok.data) }
        }
    }

    fun selfEnroll(subjectId: Int) {
        viewModelScope.launch {
            if (repo.selfEnroll(subjectId) is Outcome.Success) load()
        }
    }
}
