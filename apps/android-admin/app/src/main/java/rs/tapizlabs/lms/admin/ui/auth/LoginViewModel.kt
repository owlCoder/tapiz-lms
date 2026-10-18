package rs.tapizlabs.lms.admin.ui.auth

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.data.local.TokenStore
import rs.tapizlabs.lms.admin.data.model.AdminLoginRequest
import rs.tapizlabs.lms.admin.data.model.AdminLoginResult
import rs.tapizlabs.lms.admin.data.model.AdminTotpConfirmRequest
import rs.tapizlabs.lms.admin.data.model.AdminTotpConfirmResult
import rs.tapizlabs.lms.admin.data.model.AdminTotpSetupResult
import rs.tapizlabs.lms.admin.data.model.AdminVerify2faRequest
import rs.tapizlabs.lms.admin.data.remote.AdminAuthApi
import rs.tapizlabs.lms.admin.core.friendlyForErrorBody
import retrofit2.Response
import java.io.IOException
import javax.inject.Inject

private const val SUPER_ADMIN_ROLE = "super_admin"

/** Which screen of the auth flow is currently shown. */
enum class AuthStep {
    CREDENTIALS,
    TOTP_VERIFY,
    TOTP_SETUP,
    RECOVERY_CODES,
}

data class LoginUiState(
    val step: AuthStep = AuthStep.CREDENTIALS,
    // Credentials step
    val email: String = "",
    val password: String = "",
    val isLoading: Boolean = false,
    val error: String? = null,
    // TOTP verify step
    val verifyCode: String = "",
    val challengeToken: String? = null,
    val verifyError: String? = null,
    val isVerifying: Boolean = false,
    // TOTP setup wizard (forced first-time setup)
    val tempToken: String? = null,
    val otpauthUrl: String? = null,
    val secret: String? = null,
    val setupCode: String = "",
    val setupError: String? = null,
    val isSettingUp: Boolean = false,
    // Recovery codes (shown once, after setup confirm)
    val recoveryCodes: List<String> = emptyList(),
    val recoveryCodesSaved: Boolean = false,
    val pendingToken: String? = null,
    val pendingDisplayName: String? = null,
    val pendingRole: String? = null,
    // Terminal state: fully logged in and ready to navigate to main.
    val loggedIn: Boolean = false,
)

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val authApi: AdminAuthApi,
    private val tokenStore: TokenStore,
    @ApplicationContext private val appContext: Context,
) : ViewModel() {

    private val _uiState = MutableStateFlow(LoginUiState())
    val uiState: StateFlow<LoginUiState> = _uiState.asStateFlow()

    init {
        // Best-effort warm-up: fired once as soon as the auth flow appears, so
        // the serverless function is already warm by the time the admin
        // finishes typing credentials and submits login/verify-2fa. Failures
        // are swallowed — this is pure latency mitigation, never user-facing.
        viewModelScope.launch {
            runCatching { authApi.warmUp() }
        }
    }

    private fun string(resId: Int) = appContext.getString(resId)

    fun onEmailChange(value: String) {
        _uiState.update { it.copy(email = value, error = null) }
    }

    fun onPasswordChange(value: String) {
        _uiState.update { it.copy(password = value, error = null) }
    }

    fun onVerifyCodeChange(value: String) {
        _uiState.update { it.copy(verifyCode = value, verifyError = null) }
    }

    fun onSetupCodeChange(value: String) {
        _uiState.update { it.copy(setupCode = value, setupError = null) }
    }

    fun onRecoveryCodesSavedChange(value: Boolean) {
        _uiState.update { it.copy(recoveryCodesSaved = value) }
    }

    /**
     * Returns from the TOTP verify step back to credentials — e.g. the admin
     * typed the wrong account and wants to correct it instead of being stuck
     * with no way out of the 2FA step.
     */
    fun cancelTotpVerify() {
        _uiState.update {
            it.copy(step = AuthStep.CREDENTIALS, verifyCode = "", verifyError = null, isVerifying = false)
        }
    }

    /** Checks the role and, if acceptable, persists the token and marks login complete. */
    private fun finishLogin(token: String, displayName: String?, role: String?, refreshToken: String? = null) {
        if (role != null && role != SUPER_ADMIN_ROLE) {
            _uiState.update {
                it.copy(
                    isLoading = false,
                    isVerifying = false,
                    isSettingUp = false,
                    error = string(R.string.auth_error_role_rejected),
                    step = AuthStep.CREDENTIALS,
                )
            }
            return
        }
        viewModelScope.launch {
            tokenStore.save(token = token, displayName = displayName, role = role, refreshToken = refreshToken)
            _uiState.update { it.copy(loggedIn = true, isLoading = false, isVerifying = false, isSettingUp = false) }
        }
    }

    fun login() {
        val state = _uiState.value
        if (state.email.isBlank() || state.password.isBlank()) {
            _uiState.update { it.copy(error = string(R.string.auth_error_missing_credentials)) }
            return
        }
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            try {
                val response = authApi.login(AdminLoginRequest(email = state.email, password = state.password))
                if (!response.isSuccessful) {
                    _uiState.update {
                        it.copy(isLoading = false, error = friendlyAuthError(response))
                    }
                    return@launch
                }
                handleLoginResult(response.body())
            } catch (e: IOException) {
                _uiState.update { it.copy(isLoading = false, error = string(R.string.auth_error_network)) }
            } catch (e: Exception) {
                _uiState.update { it.copy(isLoading = false, error = string(R.string.auth_error_unexpected)) }
            }
        }
    }

    private fun handleLoginResult(result: AdminLoginResult?) {
        if (result == null) {
            _uiState.update { it.copy(isLoading = false, error = string(R.string.auth_error_unexpected_response)) }
            return
        }
        when {
            result.token != null -> finishLogin(result.token, displayNameOf(result.firstName, result.lastName), result.role, result.refreshToken)
            result.requiresTotpSetup == true && result.tempToken != null -> {
                _uiState.update {
                    it.copy(isLoading = false, tempToken = result.tempToken, step = AuthStep.TOTP_SETUP, error = null)
                }
                startTotpSetup(result.tempToken)
            }
            result.twoFactorRequired == true -> {
                _uiState.update { it.copy(isLoading = false, step = AuthStep.TOTP_VERIFY, challengeToken = result.challengeToken, error = null) }
            }
            else -> {
                _uiState.update { it.copy(isLoading = false, error = string(R.string.auth_error_unexpected_response)) }
            }
        }
    }

    /** Retries the initial TOTP-setup fetch after a failure (e.g. network error). */
    fun retryTotpSetup() {
        val tempToken = _uiState.value.tempToken ?: return
        startTotpSetup(tempToken)
    }

    /** Abandons a forced first-time TOTP setup and returns to credentials (e.g. after a fetch failure). */
    fun cancelTotpSetup() {
        _uiState.update {
            it.copy(
                step = AuthStep.CREDENTIALS,
                tempToken = null,
                otpauthUrl = null,
                secret = null,
                setupCode = "",
                setupError = null,
                isSettingUp = false,
            )
        }
    }

    private fun startTotpSetup(tempToken: String) {
        _uiState.update { it.copy(isSettingUp = true, setupError = null) }
        viewModelScope.launch {
            try {
                val response = authApi.initTotpSetup("Bearer $tempToken")
                if (!response.isSuccessful) {
                    _uiState.update { it.copy(isSettingUp = false, setupError = friendlyAuthError(response)) }
                    return@launch
                }
                val body: AdminTotpSetupResult? = response.body()
                if (body == null) {
                    _uiState.update { it.copy(isSettingUp = false, setupError = string(R.string.auth_error_unexpected_response)) }
                    return@launch
                }
                _uiState.update {
                    it.copy(
                        isSettingUp = false,
                        otpauthUrl = body.otpauthUrl,
                        secret = body.secret,
                    )
                }
            } catch (e: IOException) {
                _uiState.update { it.copy(isSettingUp = false, setupError = string(R.string.auth_error_network)) }
            } catch (e: Exception) {
                _uiState.update { it.copy(isSettingUp = false, setupError = string(R.string.auth_error_unexpected)) }
            }
        }
    }

    fun verify2fa() {
        val state = _uiState.value
        if (state.verifyCode.isBlank()) {
            _uiState.update { it.copy(verifyError = string(R.string.auth_error_missing_totp_code)) }
            return
        }
        val challengeToken = state.challengeToken
        if (challengeToken == null) {
            _uiState.update { it.copy(step = AuthStep.CREDENTIALS, isVerifying = false, error = string(R.string.auth_error_unexpected_response)) }
            return
        }
        _uiState.update { it.copy(isVerifying = true, verifyError = null) }
        viewModelScope.launch {
            try {
                val response = authApi.verify2fa(AdminVerify2faRequest(email = state.email, code = state.verifyCode, challengeToken = challengeToken))
                if (!response.isSuccessful) {
                    _uiState.update { it.copy(isVerifying = false, verifyError = friendlyAuthError(response)) }
                    return@launch
                }
                val body = response.body()
                if (body?.token == null) {
                    _uiState.update { it.copy(isVerifying = false, verifyError = string(R.string.auth_error_unexpected_response)) }
                    return@launch
                }
                finishLogin(body.token, displayNameOf(body.firstName, body.lastName), body.role, body.refreshToken)
            } catch (e: IOException) {
                _uiState.update { it.copy(isVerifying = false, verifyError = string(R.string.auth_error_network)) }
            } catch (e: Exception) {
                _uiState.update { it.copy(isVerifying = false, verifyError = string(R.string.auth_error_unexpected)) }
            }
        }
    }

    fun confirmTotpSetup() {
        val state = _uiState.value
        val tempToken = state.tempToken
        if (tempToken == null) {
            _uiState.update { it.copy(setupError = string(R.string.auth_error_session_expired), step = AuthStep.CREDENTIALS) }
            return
        }
        if (state.setupCode.isBlank()) {
            _uiState.update { it.copy(setupError = string(R.string.auth_error_missing_totp_code)) }
            return
        }
        _uiState.update { it.copy(isSettingUp = true, setupError = null) }
        viewModelScope.launch {
            try {
                val response = authApi.confirmTotpSetup("Bearer $tempToken", AdminTotpConfirmRequest(totpCode = state.setupCode))
                if (!response.isSuccessful) {
                    _uiState.update { it.copy(isSettingUp = false, setupError = friendlyAuthError(response)) }
                    return@launch
                }
                val body: AdminTotpConfirmResult? = response.body()
                if (body == null) {
                    _uiState.update { it.copy(isSettingUp = false, setupError = string(R.string.auth_error_unexpected_response)) }
                    return@launch
                }
                if (body.role != SUPER_ADMIN_ROLE) {
                    _uiState.update {
                        it.copy(
                            isSettingUp = false,
                            step = AuthStep.CREDENTIALS,
                            error = string(R.string.auth_error_role_rejected),
                        )
                    }
                    return@launch
                }
                _uiState.update {
                    it.copy(
                        isSettingUp = false,
                        step = AuthStep.RECOVERY_CODES,
                        recoveryCodes = body.recoveryCodes,
                        recoveryCodesSaved = false,
                        pendingToken = body.token,
                        pendingDisplayName = displayNameOf(body.firstName, body.lastName),
                        pendingRole = body.role,
                    )
                }
            } catch (e: IOException) {
                _uiState.update { it.copy(isSettingUp = false, setupError = string(R.string.auth_error_network)) }
            } catch (e: Exception) {
                _uiState.update { it.copy(isSettingUp = false, setupError = string(R.string.auth_error_unexpected)) }
            }
        }
    }

    /** Called once the admin checks the "codes saved" box and taps continue. */
    fun finishRecoveryCodes() {
        val state = _uiState.value
        val token = state.pendingToken ?: return
        if (!state.recoveryCodesSaved) return
        finishLogin(token, state.pendingDisplayName, state.pendingRole)
    }

    private fun displayNameOf(firstName: String?, lastName: String?): String? {
        val name = listOfNotNull(firstName, lastName).joinToString(" ").trim()
        return name.ifBlank { null }
    }

    /**
     * Prefers the backend's stable `code` field (e.g. `INVALID_TOTP_CODE`) over a
     * generic per-status message, so a wrong 2FA code shows actionable copy instead
     * of a raw "Zahtev nije uspeo (400)." — see `friendlyForErrorBody`/`friendlyForCode`.
     */
    private fun friendlyAuthError(response: Response<*>): String {
        val rawBody = runCatching { response.errorBody()?.string() }.getOrNull()
        return friendlyForErrorBody(rawBody, response.code()) ?: friendlyAuthError(response.code())
    }

    private fun friendlyAuthError(code: Int): String = when (code) {
        401 -> string(R.string.auth_error_401)
        403 -> string(R.string.auth_error_403)
        404 -> string(R.string.auth_error_404)
        409 -> string(R.string.auth_error_409)
        in 500..599 -> string(R.string.auth_error_5xx)
        else -> appContext.getString(R.string.auth_error_generic_code, code)
    }
}
