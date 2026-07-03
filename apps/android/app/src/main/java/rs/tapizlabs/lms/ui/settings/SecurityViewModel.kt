package rs.tapizlabs.lms.ui.settings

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

data class SecurityUiState(
    val loading: Boolean = true,
    val twoFactorEnabled: Boolean = false,
    val method: String? = null,
    val working: Boolean = false,
    val error: String? = null,
    val message: String? = null,
    // TOTP setup flow.
    val totpSecret: String? = null,
    val totpOtpauthUrl: String? = null,
    val totpCode: String = "",
    val recoveryCodes: List<String> = emptyList(),
    // Deactivate flow.
    val showDeactivate: Boolean = false,
    val deactivatePassword: String = "",
    val deactivated: Boolean = false,
)

/** Account security: 2FA status/toggle, TOTP setup, account deactivation. */
@HiltViewModel
class SecurityViewModel @Inject constructor(
    private val repo: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(SecurityUiState())
    val state: StateFlow<SecurityUiState> = _state.asStateFlow()

    init { load() }

    fun consumeMessage() = _state.update { it.copy(message = null) }
    fun clearError() = _state.update { it.copy(error = null) }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.twoFactorStatus()) {
                is Outcome.Success -> _state.update { it.copy(loading = false, twoFactorEnabled = r.data.enabled, method = r.data.method) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    /** Email 2FA: simple on/off. TOTP uses the setup flow instead. */
    fun toggleEmail2fa(enable: Boolean) {
        _state.update { it.copy(working = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.toggle2fa(enable, if (enable) "email" else null)) {
                is Outcome.Success -> { _state.update { it.copy(working = false, message = if (enable) CurrentStrings.value.security2faEnabledToast else CurrentStrings.value.security2faDisabledToast) }; load() }
                is Outcome.Failure -> _state.update { it.copy(working = false, error = r.message) }
            }
        }
    }

    fun disable2fa() {
        _state.update { it.copy(working = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.toggle2fa(false, null)) {
                is Outcome.Success -> { _state.update { it.copy(working = false, message = CurrentStrings.value.security2faDisabledToast, recoveryCodes = emptyList()) }; load() }
                is Outcome.Failure -> _state.update { it.copy(working = false, error = r.message) }
            }
        }
    }

    fun startTotpSetup() {
        _state.update { it.copy(working = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.initTotp()) {
                is Outcome.Success -> _state.update {
                    it.copy(working = false, totpSecret = r.data.secret, totpOtpauthUrl = r.data.otpauthUrl, recoveryCodes = r.data.recoveryCodes)
                }
                is Outcome.Failure -> _state.update { it.copy(working = false, error = r.message) }
            }
        }
    }

    fun setTotpCode(v: String) = _state.update { it.copy(totpCode = v.filter(Char::isDigit), error = null) }

    fun cancelTotpSetup() = _state.update { it.copy(totpSecret = null, totpOtpauthUrl = null, totpCode = "") }

    fun confirmTotpSetup() {
        val code = _state.value.totpCode
        if (code.length < 6) { _state.update { it.copy(error = CurrentStrings.value.securityEnter6DigitCodeError) }; return }
        _state.update { it.copy(working = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.confirmTotp(code)) {
                is Outcome.Success -> {
                    _state.update { it.copy(working = false, totpSecret = null, totpOtpauthUrl = null, totpCode = "", recoveryCodes = r.data.recoveryCodes, message = CurrentStrings.value.securityTotpActivatedToast) }
                    load()
                }
                is Outcome.Failure -> _state.update { it.copy(working = false, error = r.message) }
            }
        }
    }

    // ── Deactivate ─────────────────────────────────────────────────────────────
    fun openDeactivate() = _state.update { it.copy(showDeactivate = true, deactivatePassword = "", error = null) }
    fun closeDeactivate() = _state.update { it.copy(showDeactivate = false, deactivatePassword = "") }
    fun setDeactivatePassword(v: String) = _state.update { it.copy(deactivatePassword = v, error = null) }

    fun confirmDeactivate() {
        val pw = _state.value.deactivatePassword
        if (pw.isBlank()) { _state.update { it.copy(error = CurrentStrings.value.securityEnterPasswordConfirmError) }; return }
        _state.update { it.copy(working = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.deactivateAccount(pw)) {
                is Outcome.Success -> _state.update { it.copy(working = false, deactivated = true) }
                is Outcome.Failure -> _state.update { it.copy(working = false, error = r.message) }
            }
        }
    }

    fun logout(onDone: () -> Unit) {
        viewModelScope.launch { repo.logout(); onDone() }
    }
}
