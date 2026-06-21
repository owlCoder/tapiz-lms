package rs.tapizlms.app.data.repository

import kotlinx.coroutines.flow.Flow
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.TokenStore
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.ChangePasswordRequest
import rs.tapizlms.app.data.model.LoginRequest
import rs.tapizlms.app.data.model.LoginResponse
import rs.tapizlms.app.data.model.QrConfirmRequest
import rs.tapizlms.app.data.model.DeactivateAccountRequest
import rs.tapizlms.app.data.model.RegisterRequest
import rs.tapizlms.app.data.model.RefreshSessionRequest
import rs.tapizlms.app.data.model.RequestPasswordResetRequest
import rs.tapizlms.app.data.model.Toggle2faRequest
import rs.tapizlms.app.data.model.TotpConfirmRequest
import rs.tapizlms.app.data.model.TotpConfirmResponse
import rs.tapizlms.app.data.model.TotpSetup
import rs.tapizlms.app.data.model.TwoFactorStatus
import rs.tapizlms.app.data.model.UpdateStudentProfileRequest
import rs.tapizlms.app.data.model.StudentProfile
import rs.tapizlms.app.data.model.Verify2faRequest
import rs.tapizlms.app.data.remote.TapizApi
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AuthRepository @Inject constructor(
    private val api: TapizApi,
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
    private val sessionManager: SessionManager,
) {
    // Profile changes rarely; cache it so re-opening the Profile screen doesn't
    // re-hit the API every time (the VM is recreated on each navigation).
    private val profileCache = rs.tapizlms.app.core.TtlCache<String, StudentProfile>(ttlMillis = 300_000)

    val token: Flow<String?> = tokenStore.token
    val displayName: Flow<String?> = tokenStore.displayName
    /** Role of the current session — drives the role-aware navigation graph. */
    val role: Flow<String?> = tokenStore.role

    suspend fun login(email: String, password: String): Outcome<LoginResponse> {
        val result = apiCall(unauthorizedMessage = "Pogrešan email ili lozinka.") {
            api.login(LoginRequest(email.trim(), password))
        }
        if (result is Outcome.Success) persistSession(result.data)?.let { return it }
        return result
    }

    suspend fun verify2fa(email: String, code: String): Outcome<LoginResponse> {
        val result = apiCall { api.verify2fa(Verify2faRequest(email.trim(), code.trim())) }
        if (result is Outcome.Success) persistSession(result.data)?.let { return it }
        return result
    }

    /** Approve a web login from a scanned QR token (phone must be logged in). */
    suspend fun qrConfirm(token: String): Outcome<Unit> =
        when (val r = apiCall { api.qrConfirm(QrConfirmRequest(token.trim())) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    /**
     * Persists the session for the roles this merged app serves (student +
     * assistant). Managers/admins use the web console, so they're rejected here
     * with a clear message. The role is stored so navigation can branch on it.
     */
    private suspend fun persistSession(data: LoginResponse): Outcome.Failure? {
        if (data.twoFactorRequired) return null // caller handles the 2FA step
        val token = data.token ?: return Outcome.Failure("Nije dobijen token za prijavu.")
        if (data.role != null && data.role !in SUPPORTED_ROLES) {
            return Outcome.Failure("Ova aplikacija je za studente i asistente.")
        }
        tokenStore.save(token, data.refreshToken, data.displayName, data.role)
        return null
    }

    suspend fun register(request: RegisterRequest): Outcome<Unit> =
        when (val r = apiCall { api.register(request) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    suspend fun profile(): Outcome<StudentProfile> =
        profileCache.getOrLoad("me") {
            offlineCache.getOrFetch("auth:profile", StudentProfile.serializer()) {
                apiCall { api.studentProfile() }
            }
        }

    /** Force a fresh profile fetch (pull-to-refresh). */
    suspend fun refreshProfile(): Outcome<StudentProfile> {
        profileCache.invalidate("me")
        return profile()
    }

    suspend fun updateProfile(firstName: String, lastName: String, grupa: Int?): Outcome<Unit> =
        when (val r = apiCall { api.updateStudentProfile(UpdateStudentProfileRequest(firstName.trim(), lastName.trim(), grupa)) }) {
            is Outcome.Success -> {
                profileCache.invalidate("me")
                offlineCache.invalidate("auth:profile")
                Outcome.Success(Unit)
            }
            is Outcome.Failure -> r
        }

    suspend fun changePassword(current: String, new: String): Outcome<Unit> =
        when (val r = apiCall { api.changePassword(ChangePasswordRequest(current, new)) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    suspend fun requestPasswordReset(email: String): Outcome<Unit> =
        when (val r = apiCall { api.requestPasswordReset(RequestPasswordResetRequest(email.trim())) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    // ── 2FA ──────────────────────────────────────────────────────────────────
    suspend fun twoFactorStatus(): Outcome<TwoFactorStatus> = apiCall { api.twoFactorStatus() }

    suspend fun toggle2fa(enabled: Boolean, method: String?): Outcome<Unit> =
        when (val r = apiCall { api.toggle2fa(Toggle2faRequest(enabled, method)) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    suspend fun initTotp(): Outcome<TotpSetup> = apiCall { api.initTotp() }

    suspend fun confirmTotp(code: String): Outcome<TotpConfirmResponse> =
        apiCall { api.confirmTotp(TotpConfirmRequest(code.trim())) }

    suspend fun deactivateAccount(password: String): Outcome<Unit> =
        when (val r = apiCall { api.deactivateAccount(DeactivateAccountRequest(password)) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    suspend fun refresh(): Outcome<LoginResponse> {
        val refreshToken = tokenStore.currentRefreshToken()
            ?: return Outcome.Failure("Sesija je istekla. Prijavi se ponovo.", 401)
        val result = apiCall { api.refresh(RefreshSessionRequest(refreshToken)) }
        if (result is Outcome.Success) {
            result.data.token?.let { tokenStore.save(it, result.data.refreshToken, result.data.displayName, result.data.role) }
        }
        return result
    }

    suspend fun logout() {
        profileCache.clear()
        sessionManager.clear()
    }

    companion object {
        /** Roles allowed into this merged app; everyone else uses the web console. */
        private val SUPPORTED_ROLES = setOf("student", "assistant")
    }
}
