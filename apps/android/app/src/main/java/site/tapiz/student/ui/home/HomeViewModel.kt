package site.tapiz.student.ui.home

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
import site.tapiz.student.data.model.MyAttendanceResponse
import site.tapiz.student.data.model.Subject
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

/**
 * A session the student actually attended, paired with its subject. Built from
 * the attendance records (which carry the real `recordedAt` timestamp + session
 * type) — there is no "scheduled date" in the LMS, so the agenda is an
 * attendance log, exactly like the web calendar marks days by `recordedAt`.
 */
data class AgendaItem(
    val subject: Subject,
    val sessionId: Int,
    val sessionNumber: Int,
    val sessionType: String?,
    /** ISO timestamp the attendance was recorded — the authoritative date/time. */
    val recordedAt: String?,
)

data class HomeUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val subjects: List<Subject> = emptyList(),
    val agenda: List<AgendaItem> = emptyList(),
    /** Aggregate attendance across all enrolled subjects, for the dashboard graphic. */
    val attendedTotal: Int = 0,
    val sessionsTotal: Int = 0,
    val error: String? = null,
) {
    /** Overall attendance ratio 0..1 across all subjects (0 when nothing scheduled). */
    val attendanceRatio: Float
        get() = if (sessionsTotal <= 0) 0f else (attendedTotal.toFloat() / sessionsTotal).coerceIn(0f, 1f)
}

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init { load() }

    /** Re-pull dashboard data (used on resume so a fresh check-in shows up). */
    fun refresh() = load()

    /** Pull-to-refresh: bypass caches, no skeleton flicker. */
    fun pullRefresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.invalidateAttendance()
            fetch()
        }
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        when (val subjectsResult = repo.enrolledSubjects()) {
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = subjectsResult.message) }
            is Outcome.Success -> {
                val subjects = subjectsResult.data
                _state.update { it.copy(subjects = subjects) }

                // Fan out per subject in parallel: each subject's attendance carries
                // the recorded sessions (real date + type). One agenda entry per
                // attended session, plus per-subject totals for the overview graphic.
                val perSubject = coroutineScope {
                    subjects.map { subject ->
                        async {
                            val attendance = (repo.attendance(subject.id) as? Outcome.Success)?.data
                                ?: MyAttendanceResponse()
                            val items = attendance.attendances.map { rec ->
                                AgendaItem(
                                    subject = subject,
                                    sessionId = rec.session?.id ?: 0,
                                    sessionNumber = rec.session?.sessionNumber ?: 0,
                                    sessionType = rec.session?.sessionType,
                                    recordedAt = rec.recordedAt,
                                )
                            }
                            items to attendance
                        }
                    }.awaitAll()
                }

                val agenda = perSubject.flatMap { it.first }
                val attendedTotal = perSubject.sumOf { it.second.attendedCount }
                val sessionsTotal = perSubject.sumOf { it.second.totalSessions }

                _state.update {
                    it.copy(
                        loading = false,
                        refreshing = false,
                        agenda = agenda,
                        attendedTotal = attendedTotal,
                        sessionsTotal = sessionsTotal,
                    )
                }
            }
        }
    }
}
