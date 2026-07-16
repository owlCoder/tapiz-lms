package rs.tapizlabs.lms.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.data.local.AppLockStore
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AppLockUiState(
    val configLoading: Boolean = true,
    val lockEnabled: Boolean = false,
    val biometricEnabled: Boolean = false,
    val hasPinSet: Boolean = false,
    val isUnlockedThisSession: Boolean = false,
    val pinInput: String = "",
    val error: String? = null,
)

/**
 * Drives the app-lock gate shown in [RootNavigation] on top of `SessionState.LoggedIn`.
 * The unlocked flag is deliberately in-memory only (this ViewModel's own
 * [MutableStateFlow], never written to [AppLockStore]) so it resets naturally on
 * process death — the gate is checked once per cold start, not persisted.
 */
@HiltViewModel
class AppLockViewModel @Inject constructor(
    private val appLockStore: AppLockStore,
) : ViewModel() {

    private val config: StateFlow<Triple<Boolean, Boolean, Boolean>> = combine(
        appLockStore.enabled,
        appLockStore.biometricEnabled,
        appLockStore.hasPinSet,
    ) { enabled, biometric, hasPin -> Triple(enabled, biometric, hasPin) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, Triple(false, false, false))

    private val _unlocked = MutableStateFlow(false)
    private val _pinInput = MutableStateFlow("")
    private val _error = MutableStateFlow<String?>(null)

    val state: StateFlow<AppLockUiState> = combine(config, _unlocked, _pinInput, _error) { cfg, unlocked, pin, error ->
        val (enabled, biometric, hasPin) = cfg
        AppLockUiState(
            configLoading = false,
            lockEnabled = enabled,
            biometricEnabled = biometric,
            hasPinSet = hasPin,
            isUnlockedThisSession = unlocked,
            pinInput = pin,
            error = error,
        )
    }.stateIn(viewModelScope, SharingStarted.Eagerly, AppLockUiState())

    fun onPinDigit(digit: Char) {
        if (!digit.isDigit()) return
        _pinInput.update { if (it.length >= 6) it else it + digit }
        _error.value = null
    }

    fun onPinBackspace() {
        _pinInput.update { it.dropLast(1) }
        _error.value = null
    }

    fun submitPin() {
        val pin = _pinInput.value
        viewModelScope.launch {
            val ok = appLockStore.verifyPin(pin)
            if (ok) {
                _unlocked.value = true
                _pinInput.value = ""
                _error.value = null
            } else {
                _pinInput.value = ""
                _error.value = CurrentStrings.value.appLockWrongPinError
            }
        }
    }

    fun onBiometricSuccess() {
        _unlocked.value = true
        _error.value = null
    }

    fun onBiometricFailed(message: String?) {
        _error.value = message ?: CurrentStrings.value.appLockBiometricFailedError
    }

    fun consumeError() {
        _error.value = null
    }
}
