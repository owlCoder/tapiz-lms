package site.tapiz.student.ui.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.Subject
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

data class SubjectAttendance(
    val subject: Subject,
    val attended: Int,
    val total: Int,
) {
    val missed: Int get() = (total - attended).coerceAtLeast(0)
    val ratio: Float get() = if (total <= 0) 0f else attended.toFloat() / total
}

data class AttendanceOverviewState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val rows: List<SubjectAttendance> = emptyList(),
)

@HiltViewModel
class AttendanceOverviewViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AttendanceOverviewState())
    val state: StateFlow<AttendanceOverviewState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true) }
        viewModelScope.launch { repo.invalidateAttendance(); fetch() }
    }

    private suspend fun fetch() {
        val subjects = (repo.enrolledSubjects() as? Outcome.Success)?.data ?: emptyList()
        val rows = coroutineScope {
            subjects.map { subject ->
                async {
                    val att = (repo.attendance(subject.id) as? Outcome.Success)?.data
                    SubjectAttendance(subject, attended = att?.attendedCount ?: 0, total = att?.totalSessions ?: 0)
                }
            }.awaitAll()
        }
        _state.update { it.copy(loading = false, refreshing = false, rows = rows) }
    }
}
