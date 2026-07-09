package rs.tapizlabs.lms.ui.attendance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.repository.StudentRepository
import javax.inject.Inject

/** Refresh this long before the token expires so the shown QR is never stale. */
private const val REFRESH_MARGIN_S = 30
/** Retry delay after a failed token fetch. */
private const val RETRY_DELAY_MS = 5_000L

data class MyQrUiState(
    val loading: Boolean = true,
    val token: String? = null,
    val expiresIn: Int = 0,
    /** Wall-clock millis when the current token expires — drives the countdown. */
    val expiresAtMillis: Long = 0L,
    val error: String? = null,
)

/**
 * Drives the student's personal "Moj QR" sheet: fetches the short-lived signed
 * token and keeps rotating it while the sheet is open ([start] … [stop]). The
 * loop is owned here (not in a LaunchedEffect) so the refresh cadence follows
 * the server-provided `expiresIn` rather than a hardcoded interval.
 */
@HiltViewModel
class MyQrViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(MyQrUiState())
    val state: StateFlow<MyQrUiState> = _state.asStateFlow()

    private var loop: Job? = null

    fun start() {
        if (loop?.isActive == true) return
        loop = viewModelScope.launch {
            while (isActive) {
                when (val r = repo.myQrToken()) {
                    is Outcome.Success -> {
                        val expiresIn = r.data.expiresIn
                        _state.update {
                            MyQrUiState(
                                loading = false,
                                token = r.data.token,
                                expiresIn = expiresIn,
                                expiresAtMillis = System.currentTimeMillis() + expiresIn * 1000L,
                            )
                        }
                        delay((expiresIn - REFRESH_MARGIN_S).coerceAtLeast(15) * 1000L)
                    }
                    is Outcome.Failure -> {
                        // Keep the last (still valid) QR visible if we have one; only
                        // surface the error when there's nothing usable to show.
                        _state.update { it.copy(loading = false, error = if (it.token == null) r.message else it.error) }
                        delay(RETRY_DELAY_MS)
                    }
                }
            }
        }
    }

    fun stop() {
        loop?.cancel()
        loop = null
        _state.update { MyQrUiState() }
    }
}
