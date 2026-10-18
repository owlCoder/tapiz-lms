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

data class AuthUiState(
    val loading: Boolean = false,
    val error: String? = null,
    val twoFactorRequired: Boolean = false,
    val twoFactorEmail: String? = null,
    val challengeToken: String? = null,
)

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val repo: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    fun cancelTwoFactor() { _state.value = AuthUiState() }

    fun clearError() = _state.update { it.copy(error = null) }

    fun showError(message: String) = _state.update { it.copy(error = message) }

    fun login(email: String, password: String, onLoggedIn: () -> Unit) {
        if (email.isBlank() || password.isBlank()) {
            _state.update { it.copy(error = CurrentStrings.value.authEnterEmailPasswordError) }
            return
        }
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.login(email, password)) {
                is Outcome.Success -> {
                    if (r.data.twoFactorRequired) {
                        _state.update {
                            it.copy(loading = false, twoFactorRequired = true, twoFactorEmail = r.data.email ?: email.trim(), challengeToken = r.data.challengeToken)
                        }
                    } else {
                        _state.update { it.copy(loading = false) }
                        onLoggedIn()
                    }
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    fun verify2fa(code: String, onLoggedIn: () -> Unit) {
        val email = _state.value.twoFactorEmail ?: return
        val challengeToken = _state.value.challengeToken ?: return
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.verify2fa(email, code, challengeToken)) {
                is Outcome.Success -> {
                    _state.update { it.copy(loading = false, twoFactorRequired = false, challengeToken = null) }
                    onLoggedIn()
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }
}
