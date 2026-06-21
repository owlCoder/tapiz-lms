package site.tapiz.student.data.repository

import kotlinx.coroutines.flow.Flow
import site.tapiz.student.core.Outcome
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.local.TokenStore
import site.tapiz.student.data.local.OfflineCache
import site.tapiz.student.data.model.ChangePasswordRequest
import site.tapiz.student.data.model.LoginRequest
import site.tapiz.student.data.model.LoginResponse
import site.tapiz.student.data.model.QrConfirmRequest
import site.tapiz.student.data.model.DeactivateAccountRequest
import site.tapiz.student.data.model.RegisterRequest
import site.tapiz.student.data.model.RefreshSessionRequest
import site.tapiz.student.data.model.RequestPasswordResetRequest
import site.tapiz.student.data.model.Toggle2faRequest
import site.tapiz.student.data.model.TotpConfirmRequest
import site.tapiz.student.data.model.TotpConfirmResponse
import site.tapiz.student.data.model.TotpSetup
import site.tapiz.student.data.model.TwoFactorStatus
import site.tapiz.student.data.model.UpdateStudentProfileRequest
import site.tapiz.student.data.model.StudentProfile
import site.tapiz.student.data.model.Verify2faRequest
import site.tapiz.student.data.remote.TapizApi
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
    private val profileCache = site.tapiz.student.core.TtlCache<String, StudentProfile>(ttlMillis = 300_000)

    val token: Flow<String?> = tokenStore.token
    val displayName: Flow<String?> = tokenStore.displayName

    suspend fun login(email: String, password: String): Outcome<LoginResponse> {
        val result = apiCall(unauthorizedMessage = "Pogrešan email ili lozinka.") {
            api.login(LoginRequest(email.trim(), password))
        }
        if (result is Outcome.Success) persistIfStudent(result.data)?.let { return it }
        return result
    }

    suspend fun verify2fa(email: String, code: String): Outcome<LoginResponse> {
        val result = apiCall { api.verify2fa(Verify2faRequest(email.trim(), code.trim())) }
        if (result is Outcome.Success) persistIfStudent(result.data)?.let { return it }
        return result
    }

    /** Approve a web login from a scanned QR token (phone must be logged in). */
    suspend fun qrConfirm(token: String): Outcome<Unit> =
        when (val r = apiCall { api.qrConfirm(QrConfirmRequest(token.trim())) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    /**
     * Saves the token only for student logins. Other roles (assistant/manager)
     * use a separate app, so we reject them here with a clear message.
     */
    private suspend fun persistIfStudent(data: LoginResponse): Outcome.Failure? {
        if (data.twoFactorRequired) return null // caller handles the 2FA step
        val token = data.token ?: return Outcome.Failure("Nije dobijen token za prijavu.")
        if (data.role != null && data.role != "student") {
            return Outcome.Failure("Ova aplikacija je samo za studente.")
        }
        tokenStore.save(token, data.refreshToken, data.displayName)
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
            result.data.token?.let { tokenStore.save(it, result.data.refreshToken, result.data.displayName) }
        }
        return result
    }

    suspend fun logout() {
        profileCache.clear()
        sessionManager.clear()
    }
}
