package rs.tapizlabs.lms.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class PasswordUiState(
    val loading: Boolean = false,
    val error: String? = null,
    val done: Boolean = false,   // success terminal state (screen shows confirmation)
)

/** Backs change-password, request-reset and confirm-reset screens. */
@HiltViewModel
class PasswordViewModel @Inject constructor(
    private val repo: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(PasswordUiState())
    val state: StateFlow<PasswordUiState> = _state.asStateFlow()

    fun clearError() = _state.update { it.copy(error = null) }

    /** Clear back to the initial state (e.g. when an overlay re-opens). */
    fun reset() = _state.update { PasswordUiState() }

    fun changePassword(current: String, new: String, confirm: String) {
        validate(new, confirm)?.let { msg -> _state.update { it.copy(error = msg) }; return }
        if (current.isBlank()) { _state.update { it.copy(error = CurrentStrings.value.passwordEnterCurrentError) }; return }
        run { repo.changePassword(current, new) }
    }

    fun requestReset(email: String) {
        if (email.isBlank()) { _state.update { it.copy(error = CurrentStrings.value.loginEnterEmailError) }; return }
        run { repo.requestPasswordReset(email) }
    }

    /** Shared submit: flips loading, runs [block], maps to done/error. */
    private fun run(block: suspend () -> Outcome<Unit>) {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = block()) {
                is Outcome.Success -> _state.update { it.copy(loading = false, done = true) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    /** New-password rules mirror the backend (min 8) plus a match check. */
    private fun validate(new: String, confirm: String): String? {
        val strings = CurrentStrings.value
        return when {
            new.length < 8 -> strings.passwordNewLengthErrorMessage
            new != confirm -> strings.registerPasswordMismatchError
            else -> null
        }
    }
}
