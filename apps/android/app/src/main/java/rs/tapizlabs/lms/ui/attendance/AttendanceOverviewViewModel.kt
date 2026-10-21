package rs.tapizlabs.lms.ui.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.attendanceAtRisk
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.StudentRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class SubjectAttendance(
    val subject: Subject,
    val attended: Int,
    val total: Int,
) {
    val atRisk: Boolean get() = subject.attendanceAtRisk(attended, total)
    val missed: Int get() = (total - attended).coerceAtLeast(0)
    val ratio: Float get() = if (total <= 0) 0f else attended.toFloat() / total
}

data class AttendanceOverviewState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val rows: List<SubjectAttendance> = emptyList(),
    val error: String? = null,
)

@HiltViewModel
class AttendanceOverviewViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AttendanceOverviewState())
    val state: StateFlow<AttendanceOverviewState> = _state.asStateFlow()
    private var loadJob: Job? = null

    init { load() }

    fun load() {
        loadJob?.cancel()
        _state.update { it.copy(loading = it.rows.isEmpty(), error = null) }
        loadJob = viewModelScope.launch { fetch() }
    }

    fun refresh() {
        loadJob?.cancel()
        _state.update { it.copy(refreshing = true, error = null) }
        loadJob = viewModelScope.launch { repo.invalidateAttendance(); fetch() }
    }

    private suspend fun fetch() {
        val subjectsResult = repo.enrolledSubjects()
        if (subjectsResult is Outcome.Failure) {
            _state.update { it.copy(loading = false, refreshing = false, error = subjectsResult.message) }
            return
        }
        val subjects = (subjectsResult as Outcome.Success).data
        val semaphore = Semaphore(4)
        val results = coroutineScope {
            subjects.map { subject ->
                async {
                    subject to semaphore.withPermit { repo.attendance(subject.id) }
                }
            }.awaitAll()
        }
        val rows = results.mapNotNull { (subject, result) ->
            (result as? Outcome.Success)?.data?.let { att ->
                SubjectAttendance(subject, attended = att.attendedCount, total = att.totalSessions)
            }
        }
        val failures = results.count { it.second is Outcome.Failure }
        _state.update {
            it.copy(
                loading = false,
                refreshing = false,
                rows = rows,
                error = if (failures > 0) CurrentStrings.value.attendancePartiallyUnavailableError else null,
            )
        }
    }
}
