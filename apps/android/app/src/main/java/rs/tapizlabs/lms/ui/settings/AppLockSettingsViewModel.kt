package rs.tapizlabs.lms.ui.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.data.local.AppLockStore
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

private const val MIN_PIN_LENGTH = 4
private const val MAX_PIN_LENGTH = 6

data class AppLockSettingsUiState(
    val loading: Boolean = true,
    val enabled: Boolean = false,
    val biometricEnabled: Boolean = false,
    val hasPinSet: Boolean = false,
    // PIN setup sheet.
    val showPinSheet: Boolean = false,
    val newPin: String = "",
    val confirmPin: String = "",
    val working: Boolean = false,
    val error: String? = null,
    val message: String? = null,
)

/**
 * Owns the app-lock *configuration* shown in Settings — separate from
 * [rs.tapizlabs.lms.ui.AppLockViewModel], which only drives the unlock gate.
 * Toggling `enabled` off keeps any previously-set PIN persisted (no confirmation
 * needed to re-enable later).
 */
@HiltViewModel
class AppLockSettingsViewModel @Inject constructor(
    private val appLockStore: AppLockStore,
) : ViewModel() {

    private val config: StateFlow<Triple<Boolean, Boolean, Boolean>> = combine(
        appLockStore.enabled,
        appLockStore.biometricEnabled,
        appLockStore.hasPinSet,
    ) { enabled, biometric, hasPin -> Triple(enabled, biometric, hasPin) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, Triple(false, false, false))

    private val _sheet = MutableStateFlow(SheetState())

    private data class SheetState(
        val showPinSheet: Boolean = false,
        val newPin: String = "",
        val confirmPin: String = "",
        val working: Boolean = false,
        val error: String? = null,
        val message: String? = null,
    )

    val state: StateFlow<AppLockSettingsUiState> = combine(config, _sheet) { cfg, sheet ->
        val (enabled, biometric, hasPin) = cfg
        AppLockSettingsUiState(
            loading = false,
            enabled = enabled,
            biometricEnabled = biometric,
            hasPinSet = hasPin,
            showPinSheet = sheet.showPinSheet,
            newPin = sheet.newPin,
            confirmPin = sheet.confirmPin,
            working = sheet.working,
            error = sheet.error,
            message = sheet.message,
        )
    }.stateIn(viewModelScope, SharingStarted.Eagerly, AppLockSettingsUiState())

    fun setEnabled(value: Boolean) {
        viewModelScope.launch { appLockStore.setEnabled(value) }
    }

    fun setBiometricEnabled(value: Boolean) {
        viewModelScope.launch { appLockStore.setBiometricEnabled(value) }
    }

    fun openPinSheet() = _sheet.update { it.copy(showPinSheet = true, newPin = "", confirmPin = "", error = null) }
    fun closePinSheet() = _sheet.update { it.copy(showPinSheet = false, newPin = "", confirmPin = "") }
    fun consumeMessage() = _sheet.update { it.copy(message = null) }

    fun setNewPin(v: String) = _sheet.update { it.copy(newPin = v.filter(Char::isDigit).take(MAX_PIN_LENGTH), error = null) }
    fun setConfirmPin(v: String) = _sheet.update { it.copy(confirmPin = v.filter(Char::isDigit).take(MAX_PIN_LENGTH), error = null) }

    fun savePin() {
        val newPin = _sheet.value.newPin
        val confirmPin = _sheet.value.confirmPin
        if (newPin.length !in MIN_PIN_LENGTH..MAX_PIN_LENGTH) {
            _sheet.update { it.copy(error = CurrentStrings.value.appLockPinLengthErrorFormat(MIN_PIN_LENGTH, MAX_PIN_LENGTH)) }
            return
        }
        if (newPin != confirmPin) {
            _sheet.update { it.copy(error = CurrentStrings.value.appLockPinMismatchError) }
            return
        }
        _sheet.update { it.copy(working = true, error = null) }
        viewModelScope.launch {
            appLockStore.setPin(newPin)
            _sheet.update {
                it.copy(working = false, showPinSheet = false, newPin = "", confirmPin = "", message = CurrentStrings.value.appLockPinSavedToast)
            }
        }
    }
}
