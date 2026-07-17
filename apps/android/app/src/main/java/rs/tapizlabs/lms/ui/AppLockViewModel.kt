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
    val pinLength: Int = 6,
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

    private data class Config(val enabled: Boolean, val biometric: Boolean, val hasPin: Boolean, val pinLength: Int)

    private val config: StateFlow<Config> = combine(
        appLockStore.enabled,
        appLockStore.biometricEnabled,
        appLockStore.hasPinSet,
        appLockStore.pinLength,
    ) { enabled, biometric, hasPin, pinLength -> Config(enabled, biometric, hasPin, pinLength) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, Config(false, false, false, 6))

    private val _unlocked = MutableStateFlow(false)
    private val _pinInput = MutableStateFlow("")
    private val _error = MutableStateFlow<String?>(null)

    val state: StateFlow<AppLockUiState> = combine(config, _unlocked, _pinInput, _error) { cfg, unlocked, pin, error ->
        AppLockUiState(
            configLoading = false,
            lockEnabled = cfg.enabled,
            biometricEnabled = cfg.biometric,
            hasPinSet = cfg.hasPin,
            pinLength = cfg.pinLength,
            isUnlockedThisSession = unlocked,
            pinInput = pin,
            error = error,
        )
    }.stateIn(viewModelScope, SharingStarted.Eagerly, AppLockUiState())

    fun onPinDigit(digit: Char) {
        if (!digit.isDigit()) return
        val maxLength = config.value.pinLength
        _pinInput.update { if (it.length >= maxLength) it else it + digit }
        _error.value = null
        if (_pinInput.value.length == maxLength) submitPin()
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
