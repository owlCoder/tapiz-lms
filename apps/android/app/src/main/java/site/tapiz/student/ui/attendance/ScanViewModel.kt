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
import site.tapiz.student.data.repository.AuthRepository
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

sealed interface ScanStatus {
    data object Scanning : ScanStatus
    data object Submitting : ScanStatus
    /** A web-login QR was scanned; ask the student to approve before confirming. */
    data class LoginPrompt(val token: String) : ScanStatus
    data class Success(val message: String) : ScanStatus
    data class Error(val message: String) : ScanStatus
}

@HiltViewModel
class ScanViewModel @Inject constructor(
    private val repo: StudentRepository,
    private val authRepo: AuthRepository,
) : ViewModel() {

    private val _status = MutableStateFlow<ScanStatus>(ScanStatus.Scanning)
    val status: StateFlow<ScanStatus> = _status.asStateFlow()

    // Guards against the analyzer firing the same payload many times per second.
    @Volatile private var handled = false

    private val json = Json { ignoreUnknownKeys = true }

    /**
     * Two kinds of Tapiz QR are accepted:
     * 1. **Web login** — the desktop login page encodes a URL like
     *    `https://tapiz.site/qr-confirm?token=<uuid>`. We extract the token and
     *    ask the student to approve before confirming the web session.
     * 2. **Attendance** — encodes `{ "sessionId": <int>, "token": "<str>" }`
     *    (with a `sessionId:token` plain-text fallback) → records presence.
     */
    fun onQrDetected(raw: String) {
        if (handled) return

        // Web-login QR takes priority: a confirm URL carrying a token.
        val loginToken = parseLoginToken(raw)
        if (loginToken != null) {
            handled = true
            _status.update { ScanStatus.LoginPrompt(loginToken) }
            return
        }

        val parsed = parse(raw)
        if (parsed == null) {
            // Not a recognised QR — keep scanning rather than hard-failing, so a
            // stray code in frame doesn't abort the session.
            return
        }
        handled = true
        val (sessionId, token) = parsed
        _status.update { ScanStatus.Submitting }
        viewModelScope.launch {
            when (val r = repo.scan(sessionId, token)) {
                is Outcome.Success -> _status.update { ScanStatus.Success("Prisustvo zabeleženo!") }
                is Outcome.Failure -> fail(r.message)
            }
        }
    }

    /** Approve the scanned web login (from the [ScanStatus.LoginPrompt] sheet). */
    fun confirmLogin(token: String) {
        _status.update { ScanStatus.Submitting }
        viewModelScope.launch {
            when (val r = authRepo.qrConfirm(token)) {
                is Outcome.Success -> _status.update { ScanStatus.Success("Prijava na sajtu je odobrena.") }
                is Outcome.Failure -> fail(r.message)
            }
        }
    }

    /**
     * Pulls the `token` out of a Tapiz web-login QR. Accepts a full
     * `…/qr-confirm?token=<uuid>` URL; returns null for anything else so the
     * attendance path can handle it.
     */
    private fun parseLoginToken(raw: String): String? {
        val text = raw.trim()
        if (!text.contains("qr-confirm", ignoreCase = true)) return null
        val marker = "token="
        val idx = text.indexOf(marker, ignoreCase = true)
        if (idx < 0) return null
        return text.substring(idx + marker.length).substringBefore('&').takeIf { it.isNotBlank() }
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
