package rs.tapizlabs.lms.ui.assistant.attendance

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
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.ManagedSession
import rs.tapizlabs.lms.data.model.QrSession
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.data.repository.AssistantAttendanceRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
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

    fun generate(sessionNumber: Int?, sessionType: String?) = mutate(CurrentStrings.value.assistantQrGeneratedToast) {
        attendanceRepo.generateSession(subjectId, sessionNumber, sessionType).also {
            if (it is Outcome.Success) {
                _state.update { s -> s.copy(activeQr = it.data) }
                load()
            }
        }
    }

    fun rotate(sessionId: Int) = mutate(CurrentStrings.value.assistantQrRotatedToast) {
        attendanceRepo.rotateSession(subjectId, sessionId).also {
            if (it is Outcome.Success) _state.update { s -> s.copy(activeQr = it.data) }
        }
    }

    fun invalidate(sessionId: Int) = mutate(CurrentStrings.value.assistantSessionDeactivatedToast) {
        attendanceRepo.invalidateSession(subjectId, sessionId).also {
            if (it is Outcome.Success) {
                _state.update { s -> if (s.activeQr?.sessionId == sessionId) s.copy(activeQr = null) else s }
                load()
            }
        }
    }

    // ── Manual attendance ───────────────────────────────────────────────────
    // studentId -> attendanceId for the open session, so an un-mark can find the
    // record to DELETE without re-fetching the whole list on every tap.
    private val recordIdByStudent = HashMap<Int, Int>()

    fun openManual(sessionId: Int) {
        _state.update { it.copy(sheetSessionId = sessionId, roster = emptyList(), present = emptySet()) }
        recordIdByStudent.clear()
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
     * feedback; the network mutations are serialized through [attendanceMutex] so
     * rapid double-taps and partial failures can't desync UI and backend. The
     * un-mark path uses the cached [recordIdByStudent] map (populated by
     * [reconcilePresent]) instead of re-fetching the session list per tap.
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
                    val recordId = recordIdByStudent[studentId]
                    when {
                        recordId != null -> attendanceRepo.deleteAttendance(subjectId, sessionId, recordId)
                        // Cache miss (e.g. just-marked record not yet reconciled):
                        // fall back to a single lookup rather than guessing.
                        else -> {
                            val record = (attendanceRepo.attendanceBySession(sessionId) as? Outcome.Success)
                                ?.data?.firstOrNull { it.student.id == studentId }
                            if (record != null) attendanceRepo.deleteAttendance(subjectId, sessionId, record.id)
                            else Outcome.Success(Unit)
                        }
                    }
                }
                if (result is Outcome.Failure) {
                    _state.update { it.copy(error = result.message) }
                    // Only re-sync from the server on failure — the optimistic flip
                    // already reflects success, and the cache map stays valid.
                    reconcilePresent(sessionId)
                } else if (makePresent) {
                    // A new record was created; refresh ids so a later un-mark hits
                    // the cache. One fetch per *successful mark*, not per tap.
                    reconcilePresent(sessionId)
                } else {
                    recordIdByStudent.remove(studentId)
                }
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
                    is Outcome.Success -> _state.update { it.copy(busy = false, message = CurrentStrings.value.assistantAllMarkedPresentToast) }
                    is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
                }
                reconcilePresent(sessionId)
            }
        }
    }

    /**
     * Re-derive [present] (and the record-id cache) from the authoritative
     * attendance list for the session. Called on open and after a mutation that
     * could have changed record ids — not on every toggle.
     */
    private suspend fun reconcilePresent(sessionId: Int) {
        if (_state.value.sheetSessionId != sessionId) return // sheet changed/closed meanwhile
        (attendanceRepo.attendanceBySession(sessionId) as? Outcome.Success)?.let { ok ->
            recordIdByStudent.clear()
            ok.data.forEach { recordIdByStudent[it.student.id] = it.id }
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
