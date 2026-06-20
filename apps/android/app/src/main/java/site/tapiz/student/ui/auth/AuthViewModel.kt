package site.tapiz.student.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.RegisterRequest
import site.tapiz.student.data.repository.AuthRepository
import javax.inject.Inject

data class AuthUiState(
    val loading: Boolean = false,
    val error: String? = null,
    val twoFactorRequired: Boolean = false,
    val twoFactorEmail: String? = null,
    val registeredOk: Boolean = false,
)

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val repo: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    fun clearError() = _state.update { it.copy(error = null) }

    fun login(email: String, password: String, onLoggedIn: () -> Unit) {
        if (email.isBlank() || password.isBlank()) {
            _state.update { it.copy(error = "Unesite email i lozinku.") }
            return
        }
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.login(email, password)) {
                is Outcome.Success -> {
                    if (r.data.twoFactorRequired) {
                        _state.update {
                            it.copy(loading = false, twoFactorRequired = true, twoFactorEmail = email)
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
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.verify2fa(email, code)) {
                is Outcome.Success -> {
                    _state.update { it.copy(loading = false, twoFactorRequired = false) }
                    onLoggedIn()
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    fun register(form: RegisterRequest, onDone: () -> Unit) {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.register(form)) {
                is Outcome.Success -> {
                    _state.update { it.copy(loading = false, registeredOk = true) }
                    onDone()
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }
}
