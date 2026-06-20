package site.tapiz.student.ui.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

sealed interface ScanStatus {
    data object Scanning : ScanStatus
    data object Submitting : ScanStatus
    data class Success(val message: String) : ScanStatus
    data class Error(val message: String) : ScanStatus
}

@HiltViewModel
class ScanViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _status = MutableStateFlow<ScanStatus>(ScanStatus.Scanning)
    val status: StateFlow<ScanStatus> = _status.asStateFlow()

    // Guards against the analyzer firing the same payload many times per second.
    @Volatile private var handled = false

    private val json = Json { ignoreUnknownKeys = true }

    /**
     * Tapiz attendance QR codes encode `{ "sessionId": <int>, "token": "<str>" }`.
     * We also accept a `sessionId:token` fallback so a plain-text code still works.
     */
    fun onQrDetected(raw: String) {
        if (handled) return
        handled = true

        val parsed = parse(raw)
        if (parsed == null) {
            fail("Neispravan QR kod.")
            return
        }
        val (sessionId, token) = parsed
        _status.update { ScanStatus.Submitting }
        viewModelScope.launch {
            when (val r = repo.scan(sessionId, token)) {
                is Outcome.Success -> _status.update { ScanStatus.Success("Prisustvo zabeleženo!") }
                is Outcome.Failure -> fail(r.message)
            }
        }
    }

    private fun parse(raw: String): Pair<Int, String>? {
        runCatching {
            val obj = json.parseToJsonElement(raw.trim()) as? JsonObject ?: return@runCatching null
            val sid = obj["sessionId"]?.jsonPrimitive?.content?.toIntOrNull()
            val tok = obj["token"]?.jsonPrimitive?.content
            if (sid != null && !tok.isNullOrBlank()) return sid to tok
        }
        // Fallback: "123:abcdef"
        val parts = raw.trim().split(":", limit = 2)
        val sid = parts.getOrNull(0)?.toIntOrNull()
        val tok = parts.getOrNull(1)
        return if (sid != null && !tok.isNullOrBlank()) sid to tok else null
    }

    private fun fail(message: String) {
        _status.update { ScanStatus.Error(message) }
    }

    fun reset() {
        handled = false
        _status.update { ScanStatus.Scanning }
    }
}
