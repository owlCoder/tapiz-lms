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
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MyAttendanceResponse
import site.tapiz.student.data.model.Session
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

data class SubjectDetailUiState(
    val loading: Boolean = true,
    val materials: List<Material> = emptyList(),
    val sessions: List<Session> = emptyList(),
    val attendance: MyAttendanceResponse? = null,
    val error: String? = null,
)

@HiltViewModel
class SubjectDetailViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(SubjectDetailUiState())
    val state: StateFlow<SubjectDetailUiState> = _state.asStateFlow()

    fun load(subjectId: Int) {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val m = repo.materials(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(materials = m.data) }
                is Outcome.Failure -> _state.update { it.copy(error = m.message) }
            }
            (repo.sessions(subjectId) as? Outcome.Success)?.let { s ->
                _state.update { it.copy(sessions = s.data) }
            }
            (repo.attendance(subjectId) as? Outcome.Success)?.let { a ->
                _state.update { it.copy(attendance = a.data) }
            }
            _state.update { it.copy(loading = false) }
        }
    }
}
