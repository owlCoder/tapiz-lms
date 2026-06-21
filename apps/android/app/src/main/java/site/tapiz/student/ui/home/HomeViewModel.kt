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

/** Per-subject attendance standing, for the dashboard bars + low-attendance warning. */
data class SubjectAttendance(
    val subject: Subject,
    val attended: Int,
    val total: Int,
) {
    val ratio: Float get() = if (total <= 0) 0f else (attended.toFloat() / total).coerceIn(0f, 1f)
    /** Below ~70% present is the warning zone (typical ≤30% max-absence policy). */
    val atRisk: Boolean get() = total > 0 && ratio < 0.7f
}

data class HomeUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val subjects: List<Subject> = emptyList(),
    val agenda: List<AgendaItem> = emptyList(),
    /** Per-subject attendance breakdown (sorted at-risk first), for the bars card. */
    val perSubjectAttendance: List<SubjectAttendance> = emptyList(),
    /** Aggregate attendance across all enrolled subjects, for the dashboard graphic. */
    val attendedTotal: Int = 0,
    val sessionsTotal: Int = 0,
    val error: String? = null,
) {
    /** Overall attendance ratio 0..1 across all subjects (0 when nothing scheduled). */
    val attendanceRatio: Float
        get() = if (sessionsTotal <= 0) 0f else (attendedTotal.toFloat() / sessionsTotal).coerceIn(0f, 1f)

    /** The single most recent recorded session — the dashboard "latest activity" hero. */
    val latestActivity: AgendaItem?
        get() = agenda.maxByOrNull { it.recordedAt ?: "" }

    /** Subjects whose attendance is in the warning zone. */
    val atRiskCount: Int get() = perSubjectAttendance.count { it.atRisk }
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
                            Triple(subject, items, attendance)
                        }
                    }.awaitAll()
                }

                val agenda = perSubject.flatMap { it.second }
                val attendedTotal = perSubject.sumOf { it.third.attendedCount }
                val sessionsTotal = perSubject.sumOf { it.third.totalSessions }
                // Per-subject breakdown; at-risk subjects float to the top so the
                // student sees trouble first.
                val perSubjectAttendance = perSubject
                    .map { (subject, _, att) -> SubjectAttendance(subject, att.attendedCount, att.totalSessions) }
                    .sortedWith(compareByDescending<SubjectAttendance> { it.atRisk }.thenBy { it.ratio })

                _state.update {
                    it.copy(
                        loading = false,
                        refreshing = false,
                        agenda = agenda,
                        perSubjectAttendance = perSubjectAttendance,
                        attendedTotal = attendedTotal,
                        sessionsTotal = sessionsTotal,
                    )
                }
            }
        }
    }
}
