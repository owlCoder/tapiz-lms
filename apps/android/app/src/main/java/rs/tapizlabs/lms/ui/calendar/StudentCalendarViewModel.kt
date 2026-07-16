package rs.tapizlabs.lms.ui.calendar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.AttendanceRecord
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.StudentRepository
import javax.inject.Inject

data class StudentCalendarUiState(
    val loadingSubjects: Boolean = true,
    val subjects: List<Subject> = emptyList(),
    val selectedSubject: Subject? = null,
    val loadingAttendance: Boolean = false,
    val error: String? = null,
    val month: YearMonth = YearMonth.now(),
    val attendances: List<AttendanceRecord> = emptyList(),
    val selectedDay: LocalDate? = null,
) {
    /** Attendance records grouped by the recorded day (attended sessions only). */
    val recordsByDay: Map<LocalDate, List<AttendanceRecord>> get() =
        attendances.mapNotNull { rec -> DateFormat.localDate(rec.recordedAt)?.let { it to rec } }
            .groupBy({ it.first }, { it.second })

    val sessionsThisMonthCount: Int get() =
        recordsByDay.count { (day, _) -> YearMonth.from(day) == month }
}

/**
 * Backs the student "Kalendar" screen: pick a subject, browse a month grid of that
 * subject's attended sessions (recorded via `recordedAt`), select a day to see detail.
 * Only attended days are known — [StudentRepository.attendance] never returns dates
 * for missed sessions (no attendance record exists for those).
 */
@HiltViewModel
class StudentCalendarViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(StudentCalendarUiState())
    val state: StateFlow<StudentCalendarUiState> = _state.asStateFlow()

    init { loadSubjects() }

    private fun loadSubjects() {
        _state.update { it.copy(loadingSubjects = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.enrolledSubjects()) {
                is Outcome.Success -> _state.update { it.copy(loadingSubjects = false, subjects = r.data) }
                is Outcome.Failure -> _state.update { it.copy(loadingSubjects = false, error = r.message) }
            }
        }
    }

    fun selectSubject(subject: Subject) {
        if (_state.value.selectedSubject?.id == subject.id) return
        _state.update {
            it.copy(
                selectedSubject = subject,
                loadingAttendance = true,
                error = null,
                attendances = emptyList(),
                selectedDay = null,
            )
        }
        viewModelScope.launch {
            when (val r = repo.attendance(subject.id)) {
                is Outcome.Success -> _state.update {
                    it.copy(loadingAttendance = false, attendances = r.data.attendances)
                }
                is Outcome.Failure -> _state.update { it.copy(loadingAttendance = false, error = r.message) }
            }
        }
    }

    fun prevMonth() {
        _state.update { it.copy(month = it.month.minusMonths(1), selectedDay = null) }
    }

    fun nextMonth() {
        _state.update { it.copy(month = it.month.plusMonths(1), selectedDay = null) }
    }

    fun goToday() {
        _state.update { it.copy(month = YearMonth.now(), selectedDay = null) }
    }

    fun selectDay(date: LocalDate) {
        _state.update { it.copy(selectedDay = if (it.selectedDay == date) null else date) }
    }
}
