package rs.tapizlms.app.ui.assistant.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.ManagedSession
import rs.tapizlms.app.data.model.QrSession
import rs.tapizlms.app.data.model.StudentRef
import rs.tapizlms.app.data.repository.AssistantAttendanceRepository
import rs.tapizlms.app.data.repository.AssistantSubjectsRepository
import javax.inject.Inject

data class AttendanceUiState(
    val loading: Boolean = true,
    val error: String? = null,
    val message: String? = null,
    val busy: Boolean = false,
    val sessions: List<ManagedSession> = emptyList(),
    val activeQr: QrSession? = null,          // the QR currently displayed (generate/rotate)
    // ── Manual attendance for the selected session ────────────────────────────
    val sheetSessionId: Int? = null,
    val roster: List<StudentRef> = emptyList(),
    val present: Set<Int> = emptySet(),       // studentIds currently marked present
)

/**
 * Attendance + QR for one subject: list sessions, generate/rotate/invalidate a
 * QR, and run manual attendance per session (toggle present, with bulk apply).
 * The QR is a server-rendered PNG, so there's no client-side encoding.
 */
@HiltViewModel
class AssistantAttendanceViewModel @Inject constructor(
    private val attendanceRepo: AssistantAttendanceRepository,
    private val subjectsRepo: AssistantSubjectsRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AttendanceUiState())
    val state: StateFlow<AttendanceUiState> = _state.asStateFlow()

    private var subjectId: Int = 0

    fun bind(id: Int) {
        if (subjectId == id && !_state.value.loading) return
        subjectId = id
        load()
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = attendanceRepo.sessions(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, sessions = r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun dismissQr() = _state.update { it.copy(activeQr = null) }

    fun activeQrSessionId(): Int? = _state.value.activeQr?.sessionId

    fun generate(sessionNumber: Int?, sessionType: String?) = mutate("QR generisan") {
        attendanceRepo.generateSession(subjectId, sessionNumber, sessionType).also {
            if (it is Outcome.Success) {
                _state.update { s -> s.copy(activeQr = it.data) }
                load()
            }
        }
    }

    fun rotate(sessionId: Int) = mutate("QR rotiran") {
        attendanceRepo.rotateSession(subjectId, sessionId).also {
            if (it is Outcome.Success) _state.update { s -> s.copy(activeQr = it.data) }
        }
    }

    fun invalidate(sessionId: Int) = mutate("Sesija deaktivirana") {
        attendanceRepo.invalidateSession(subjectId, sessionId).also {
            if (it is Outcome.Success) {
                _state.update { s -> if (s.activeQr?.sessionId == sessionId) s.copy(activeQr = null) else s }
                load()
            }
        }
    }

    // ── Manual attendance ───────────────────────────────────────────────────
    fun openManual(sessionId: Int) {
        _state.update { it.copy(sheetSessionId = sessionId, roster = emptyList(), present = emptySet()) }
        viewModelScope.launch {
            val roster = (subjectsRepo.enrolledStudents(subjectId) as? Outcome.Success)
                ?.data?.map { it.student }.orEmpty()
            val present = (attendanceRepo.attendanceBySession(sessionId) as? Outcome.Success)
                ?.data?.mapNotNull { it.student.id }?.toSet().orEmpty()
            _state.update { it.copy(roster = roster, present = present) }
        }
    }

    fun closeManual() = _state.update { it.copy(sheetSessionId = null) }

    /** Toggle a single student present/absent immediately. */
    fun togglePresent(studentId: Int) {
        val sessionId = _state.value.sheetSessionId ?: return
        val currentlyPresent = studentId in _state.value.present
        // Optimistic flip; revert on failure.
        _state.update {
            it.copy(present = it.present.toMutableSet().apply { if (currentlyPresent) remove(studentId) else add(studentId) })
        }
        viewModelScope.launch {
            val result = if (currentlyPresent) {
                // Find the attendance record id to delete.
                val record = (attendanceRepo.attendanceBySession(sessionId) as? Outcome.Success)
                    ?.data?.firstOrNull { it.student.id == studentId }
                if (record != null) attendanceRepo.deleteAttendance(subjectId, sessionId, record.id)
                else Outcome.Success(Unit)
            } else {
                attendanceRepo.mark(subjectId, sessionId, studentId)
            }
            if (result is Outcome.Failure) {
                _state.update { it.copy(error = result.message, present = revert(it.present, studentId, currentlyPresent)) }
            }
        }
    }

    /** Mark every enrolled student present in one bulk call. */
    fun markAllPresent() {
        val sessionId = _state.value.sheetSessionId ?: return
        val ids = _state.value.roster.map { it.id }
        if (ids.isEmpty()) return
        mutate("Svi označeni kao prisutni") {
            attendanceRepo.markBulk(subjectId, sessionId, ids).also {
                if (it is Outcome.Success) _state.update { s -> s.copy(present = ids.toSet()) }
            }
        }
    }

    private fun revert(present: Set<Int>, studentId: Int, wasPresent: Boolean): Set<Int> =
        present.toMutableSet().apply { if (wasPresent) add(studentId) else remove(studentId) }

    private fun mutate(successText: String, block: suspend () -> Outcome<*>) {
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val r = block()) {
                is Outcome.Success -> _state.update { it.copy(busy = false, message = successText) }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
            }
        }
    }
}
