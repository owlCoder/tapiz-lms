package rs.tapizlabs.lms.ui.assistant.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.ManagedSession
import rs.tapizlabs.lms.data.model.SessionRosterEntry
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.AssistantAttendanceRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import javax.inject.Inject

private const val REPEAT_SCAN_COOLDOWN_MS = 4_000L
private const val NEXT_SCAN_DELAY_MS = 1_200L

data class ScanFeedEntry(val id: Long, val success: Boolean, val label: String)
data class AssistantScanUiState(
    val busy: Boolean = false,
    val acceptedCount: Int = 0,
    val recorded: List<SessionRosterEntry> = emptyList(),
    val lastResult: ScanFeedEntry? = null,
    val rosterLoading: Boolean = false,
    val rosterError: String? = null,
    val subjects: List<Subject> = emptyList(),
    val subjectId: Int? = null,
    val sessions: List<ManagedSession> = emptyList(),
    val sessionId: Int? = null,
    val loading: Boolean = false,
    val creating: Boolean = false,
    val error: String? = null,
)

@HiltViewModel
class AssistantScanViewModel @Inject constructor(
    private val repo: AssistantAttendanceRepository,
    private val subjectsRepo: AssistantSubjectsRepository,
) : ViewModel() {
    private val _state = MutableStateFlow(AssistantScanUiState())
    val state = _state.asStateFlow()
    private var flowGeneration = 0
    private var boundSessionId: Int? = null
    private var scanJob: Job? = null
    private var lastPayload: String? = null
    private var lastPayloadAt = 0L
    private var nextEntryId = 0L
    private val recentScans = mutableMapOf<Int, Pair<Int, SessionRosterEntry>>()

    fun open() {
        val generation = ++flowGeneration
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            val result = subjectsRepo.subjects(archived = false)
            if (generation != flowGeneration) return@launch
            when (result) {
                is Outcome.Success -> {
                    _state.update { it.copy(subjects = result.data, loading = false) }
                    val id = _state.value.subjectId?.takeIf { old -> result.data.any { it.id == old } } ?: result.data.firstOrNull()?.id
                    if (id != null) selectSubject(id)
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = result.message) }
            }
        }
    }

    fun close() { flowGeneration++; closeSession(boundSessionId) }

    fun selectSubject(id: Int) {
        val generation = ++flowGeneration
        closeSession(boundSessionId)
        _state.update { it.copy(subjectId = id, sessionId = null, recorded = emptyList(), lastResult = null, sessions = emptyList(), loading = true, creating = false, error = null) }
        viewModelScope.launch {
            val result = repo.sessions(id)
            if (generation != flowGeneration) return@launch
            when (result) {
                is Outcome.Success -> {
                    val sessions = result.data.sortedWith(compareByDescending<ManagedSession> { it.isLive }.thenByDescending { it.createdAt })
                    _state.update { it.copy(sessions = sessions, loading = false, sessionId = sessions.firstOrNull()?.id) }
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = result.message) }
            }
        }
    }

    fun selectSession(id: Int) {
        closeSession(boundSessionId)
        _state.update { it.copy(sessionId = id, recorded = emptyList(), lastResult = null) }
    }

    fun createSession(number: Int, type: String) {
        val subjectId = _state.value.subjectId ?: return
        if (_state.value.creating || number < 1) return
        val generation = flowGeneration
        closeSession(boundSessionId)
        _state.update { it.copy(creating = true, error = null, sessionId = null, recorded = emptyList(), lastResult = null) }
        viewModelScope.launch {
            val result = repo.generateSession(subjectId, number, type)
            if (generation != flowGeneration) return@launch
            when (result) {
                is Outcome.Success -> {
                    val qr = result.data
                    val session = ManagedSession(qr.sessionId, qr.sessionNumber, qr.sessionType, qrExpiresAt = qr.expiresAt, isActive = true)
                    _state.update { it.copy(creating = false, sessions = listOf(session) + it.sessions.filterNot { old -> old.id == session.id }, sessionId = session.id) }
                }
                is Outcome.Failure -> _state.update { it.copy(creating = false, error = result.message) }
            }
        }
    }

    fun bindSession(id: Int) {
        if (boundSessionId == id) return
        closeSession(boundSessionId)
        boundSessionId = id
        recentScans.clear()
        _state.update { it.copy(recorded = emptyList(), lastResult = null, acceptedCount = 0, rosterLoading = true, rosterError = null) }
    }

    fun closeSession(id: Int?) {
        if (boundSessionId != id) return
        boundSessionId = null
        scanJob?.cancel(); scanJob = null
        lastPayload = null; lastPayloadAt = 0L
        _state.update { it.copy(busy = false) }
    }

    suspend fun refreshRoster(id: Int) {
        val sequenceAtStart = _state.value.acceptedCount
        val result = repo.sessionRoster(id)
        if (boundSessionId != id) return
        when (result) {
            is Outcome.Success -> _state.update { it.copy(rosterLoading = false, rosterError = null,
                recorded = (result.data.associateBy { row -> row.student.id } + recentScans.values
                    .filter { (sequence, _) -> sequence > sequenceAtStart }.associate { (_, row) -> row.student.id to row })
                    .values.sortedByDescending { row -> row.recordedAt }) }
            is Outcome.Failure -> _state.update { it.copy(rosterLoading = false, rosterError = result.message) }
        }
    }

    fun onQrDetected(sessionId: Int, raw: String) {
        if (_state.value.busy || boundSessionId != sessionId) return
        val payload = raw.trim()
        if (payload.isEmpty()) return
        val now = System.currentTimeMillis()
        if (payload == lastPayload && now - lastPayloadAt < REPEAT_SCAN_COOLDOWN_MS) return
        lastPayload = payload; lastPayloadAt = now
        _state.update { it.copy(busy = true) }
        scanJob = viewModelScope.launch {
            val result = repo.scanStudent(sessionId, payload)
            if (boundSessionId != sessionId) return@launch
            when (result) {
                is Outcome.Success -> _state.update {
                    val student = StudentRef(result.data.studentId, result.data.firstName, result.data.lastName)
                    val row = SessionRosterEntry(student, result.data.recordedAt ?: java.time.Instant.now().toString())
                    recentScans[student.id] = (it.acceptedCount + 1) to row
                    it.copy(acceptedCount = it.acceptedCount + 1,
                        recorded = listOf(row) + it.recorded.filterNot { old -> old.student.id == student.id },
                        lastResult = ScanFeedEntry(nextEntryId++, true, student.fullName))
                }
                is Outcome.Failure -> _state.update { it.copy(lastResult = ScanFeedEntry(nextEntryId++, false, result.message)) }
            }
            delay(NEXT_SCAN_DELAY_MS)
            if (boundSessionId == sessionId) _state.update { it.copy(busy = false) }
        }
    }
}
