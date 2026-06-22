package rs.tapizlms.app.ui.assistant.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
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

    // Serializes manual-attendance writes so concurrent toggles (and bulk) can't
    // interleave and desync the present-set from the backend.
    private val attendanceMutex = Mutex()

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
            _state.update { it.copy(roster = roster) }
            reconcilePresent(sessionId)
        }
    }

    fun closeManual() = _state.update { it.copy(sheetSessionId = null) }

    /**
     * Toggle a single student present/absent. The optimistic flip gives instant
     * feedback, but the network mutations are serialized through [attendanceMutex]
     * and the present-set is reconciled from the server afterwards, so rapid
     * double-taps and partial failures can't leave UI and backend out of sync.
     */
    fun togglePresent(studentId: Int) {
        val sessionId = _state.value.sheetSessionId ?: return
        val makePresent = studentId !in _state.value.present
        // Optimistic flip for responsiveness.
        _state.update {
            it.copy(present = it.present.toMutableSet().apply { if (makePresent) add(studentId) else remove(studentId) })
        }
        viewModelScope.launch {
            attendanceMutex.withLock {
                val result = if (makePresent) {
                    attendanceRepo.mark(subjectId, sessionId, studentId)
                } else {
                    val record = (attendanceRepo.attendanceBySession(sessionId) as? Outcome.Success)
                        ?.data?.firstOrNull { it.student.id == studentId }
                    if (record != null) attendanceRepo.deleteAttendance(subjectId, sessionId, record.id)
                    else Outcome.Success(Unit)
                }
                if (result is Outcome.Failure) _state.update { it.copy(error = result.message) }
                // Always re-derive from the server — the source of truth.
                reconcilePresent(sessionId)
            }
        }
    }

    /** Mark every enrolled student present in one bulk call, then reconcile. */
    fun markAllPresent() {
        val sessionId = _state.value.sheetSessionId ?: return
        val ids = _state.value.roster.map { it.id }
        if (ids.isEmpty()) return
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            attendanceMutex.withLock {
                when (val r = attendanceRepo.markBulk(subjectId, sessionId, ids)) {
                    is Outcome.Success -> _state.update { it.copy(busy = false, message = "Svi označeni kao prisutni") }
                    is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
                }
                reconcilePresent(sessionId)
            }
        }
    }

    /** Re-derive [present] from the authoritative attendance list for the session. */
    private suspend fun reconcilePresent(sessionId: Int) {
        if (_state.value.sheetSessionId != sessionId) return // sheet changed/closed meanwhile
        (attendanceRepo.attendanceBySession(sessionId) as? Outcome.Success)?.let { ok ->
            val present = ok.data.map { it.student.id }.toSet()
            _state.update { if (it.sheetSessionId == sessionId) it.copy(present = present) else it }
        }
    }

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
