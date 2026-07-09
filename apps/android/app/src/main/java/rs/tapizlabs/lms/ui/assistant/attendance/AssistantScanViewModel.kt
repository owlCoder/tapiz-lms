package rs.tapizlabs.lms.ui.assistant.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.repository.AssistantAttendanceRepository
import javax.inject.Inject

/** Ignore repeat reads of the same QR payload for this long (student still holding the phone up). */
private const val REPEAT_SCAN_COOLDOWN_MS = 4_000L
/** Pause between an accepted scan and the next camera read, so the feedback is visible. */
private const val NEXT_SCAN_DELAY_MS = 1_200L
/** Keep only the last few results in the feed — this is live feedback, not a roster. */
private const val FEED_LIMIT = 6

/** One row in the live scan feed: a recorded student or a rejected scan. */
data class ScanFeedEntry(val id: Long, val success: Boolean, val label: String)

data class AssistantScanUiState(
    val busy: Boolean = false,
    val recordedCount: Int = 0,
    val feed: List<ScanFeedEntry> = emptyList(),
)

/**
 * Drives the assistant's continuous scan-students sheet: each decoded "Moj QR"
 * payload is submitted once (local repeat-cooldown + busy gate), the outcome is
 * pushed onto a short feed, and scanning resumes after a brief pause. The camera
 * stays bound the whole time — only the analyzer callback is gated.
 */
@HiltViewModel
class AssistantScanViewModel @Inject constructor(
    private val repo: AssistantAttendanceRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantScanUiState())
    val state: StateFlow<AssistantScanUiState> = _state.asStateFlow()

    @Volatile private var lastPayload: String? = null
    @Volatile private var lastPayloadAt = 0L
    private var nextEntryId = 0L

    fun onQrDetected(sessionId: Int, raw: String) {
        if (_state.value.busy) return
        val payload = raw.trim()
        if (payload.isEmpty()) return
        val now = System.currentTimeMillis()
        if (payload == lastPayload && now - lastPayloadAt < REPEAT_SCAN_COOLDOWN_MS) return
        lastPayload = payload
        lastPayloadAt = now

        _state.update { it.copy(busy = true) }
        viewModelScope.launch {
            when (val r = repo.scanStudent(sessionId, payload)) {
                is Outcome.Success -> _state.update {
                    it.copy(
                        recordedCount = it.recordedCount + 1,
                        feed = pushFeed(it.feed, success = true, label = "${r.data.firstName} ${r.data.lastName}"),
                    )
                }
                is Outcome.Failure -> _state.update {
                    it.copy(feed = pushFeed(it.feed, success = false, label = r.message))
                }
            }
            delay(NEXT_SCAN_DELAY_MS)
            _state.update { it.copy(busy = false) }
        }
    }

    /** Fresh sheet state when (re)opened for a session. */
    fun reset() {
        _state.value = AssistantScanUiState()
        lastPayload = null
        lastPayloadAt = 0L
    }

    private fun pushFeed(feed: List<ScanFeedEntry>, success: Boolean, label: String): List<ScanFeedEntry> =
        (listOf(ScanFeedEntry(nextEntryId++, success, label)) + feed).take(FEED_LIMIT)
}
