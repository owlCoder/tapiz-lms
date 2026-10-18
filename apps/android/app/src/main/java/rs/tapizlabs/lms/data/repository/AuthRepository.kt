package rs.tapizlabs.lms.data.repository

import kotlinx.coroutines.flow.Flow
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.TokenStore
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.LoginRequest
import rs.tapizlabs.lms.data.model.LoginResponse
import rs.tapizlabs.lms.data.model.QrConfirmRequest
import rs.tapizlabs.lms.data.model.RegisterRequest
import rs.tapizlabs.lms.data.model.RefreshSessionRequest
import rs.tapizlabs.lms.data.model.Toggle2faRequest
import rs.tapizlabs.lms.data.model.TotpConfirmRequest
import rs.tapizlabs.lms.data.model.TotpConfirmResponse
import rs.tapizlabs.lms.data.model.TotpSetup
import rs.tapizlabs.lms.data.model.TwoFactorStatus
import rs.tapizlabs.lms.data.model.StudentProfile
import rs.tapizlabs.lms.data.model.Verify2faRequest
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import rs.tapizlms.sdk.generated.apis.AuthApi
import rs.tapizlms.sdk.generated.models.AuthChangePasswordRequest as GeneratedChangePasswordRequest
import rs.tapizlms.sdk.generated.models.AuthDeactivateStudentAccountRequest as GeneratedDeactivateAccountRequest
import rs.tapizlms.sdk.generated.models.AuthGetStudentProfile200Response
import rs.tapizlms.sdk.generated.models.AuthRequestPasswordResetRequest as GeneratedRequestPasswordResetRequest
import rs.tapizlms.sdk.generated.models.AuthUpdateStudentProfileRequest as GeneratedUpdateStudentProfileRequest
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AuthRepository @Inject constructor(
    private val api: TapizApi,
    private val authApi: AuthApi,
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
    private val sessionManager: SessionManager,
) {
    // Profile changes rarely; cache it so re-opening the Profile screen doesn't
    // re-hit the API every time (the VM is recreated on each navigation).
    private val profileCache = rs.tapizlabs.lms.core.TtlCache<String, StudentProfile>(ttlMillis = 300_000)

    val token: Flow<String?> = tokenStore.token
    val displayName: Flow<String?> = tokenStore.displayName
    /** Role of the current session — drives the role-aware navigation graph. */
    val role: Flow<String?> = tokenStore.role

    suspend fun login(email: String, password: String): Outcome<LoginResponse> {
        val result = apiCall(unauthorizedMessage = CurrentStrings.value.authUnauthorizedMessage) {
            api.login(LoginRequest(email.trim(), password))
        }
        if (result is Outcome.Success) persistSession(result.data)?.let { return it }
        return result
    }

    suspend fun verify2fa(email: String, code: String, challengeToken: String): Outcome<LoginResponse> {
        val result = apiCall { api.verify2fa(Verify2faRequest(challengeToken = challengeToken, email = email.trim(), code = code.trim())) }
        if (result is Outcome.Success) persistSession(result.data)?.let { return it }
        return result
    }

    /** Approve a web login from a scanned QR token (phone must be logged in). */
    suspend fun qrConfirm(token: String): Outcome<Unit> =
        apiCall { api.qrConfirm(QrConfirmRequest(token.trim())) }.toUnit()

    /**
     * Persists the session for the roles this merged app serves (student +
     * assistant). Managers/admins use the web console, so they're rejected here
     * with a clear message. The role is stored so navigation can branch on it.
     */
    private suspend fun persistSession(data: LoginResponse): Outcome.Failure? {
        if (data.twoFactorRequired) {
            return if (data.challengeToken?.matches(Regex("[a-f0-9]{64}")) == true) null
            else Outcome.Failure(CurrentStrings.value.authNoLoginTokenError)
        }
        val token = data.token ?: return Outcome.Failure(CurrentStrings.value.authNoLoginTokenError)
        if (data.role != null && data.role !in SUPPORTED_ROLES) {
            return Outcome.Failure(CurrentStrings.value.authRoleNotSupportedError)
        }
        tokenStore.save(token, data.refreshToken, data.displayName, data.role)
        return null
    }

    // Register stays on TapizApi: the generated `AuthRegisterRequest.indexNumber`/
    // `enrollmentYear` are `z.union([string, number])` on the backend, but the OpenAPI generator
    // emitted them as empty placeholder classes (no fields at all) — there is no lossless way to
    // serialize a real value through them.
    suspend fun register(request: RegisterRequest): Outcome<Unit> =
        apiCall { api.register(request) }.toUnit()

    suspend fun profile(): Outcome<StudentProfile> =
        profileCache.getOrLoad("me") {
            offlineCache.getOrFetch("auth:profile", StudentProfile.serializer()) {
                apiCall {
                    val response = authApi.authGetStudentProfile()
                    if (!response.isSuccessful) throw HttpException(response)
                    val body = requireNotNull(response.body()) { "authGetStudentProfile: successful response with null body" }
                    toStudentProfile(body)
                }
            }
        }

    /** Force a fresh profile fetch (pull-to-refresh). */
    suspend fun refreshProfile(): Outcome<StudentProfile> {
        profileCache.invalidate("me")
        return profile()
    }

    suspend fun updateProfile(firstName: String, lastName: String, grupa: Int?): Outcome<Unit> =
        apiCall {
            val response = authApi.authUpdateStudentProfile(
                GeneratedUpdateStudentProfileRequest(firstName = firstName.trim(), lastName = lastName.trim(), grupa = grupa),
            )
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "authUpdateStudentProfile: successful response with null body" }
        }
            .onSuccess {
                profileCache.invalidate("me")
                offlineCache.invalidate("auth:profile")
            }
            .toUnit()

    suspend fun changePassword(current: String, new: String): Outcome<Unit> =
        apiCall {
            val response = authApi.authChangePassword(GeneratedChangePasswordRequest(currentPassword = current, newPassword = new))
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "authChangePassword: successful response with null body" }
        }.toUnit()

    suspend fun requestPasswordReset(email: String): Outcome<Unit> =
        apiCall {
            val response = authApi.authRequestPasswordReset(GeneratedRequestPasswordResetRequest(email = email.trim()))
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "authRequestPasswordReset: successful response with null body" }
        }.toUnit()

    private fun toStudentProfile(row: AuthGetStudentProfile200Response): StudentProfile = StudentProfile(
        email = row.email,
        firstName = row.firstName,
        lastName = row.lastName,
        grupa = row.grupa?.toInt(),
        createdAt = row.createdAt,
    )

    // ── 2FA ──────────────────────────────────────────────────────────────────
    suspend fun twoFactorStatus(): Outcome<TwoFactorStatus> = apiCall { api.twoFactorStatus() }

    suspend fun toggle2fa(enabled: Boolean, method: String?): Outcome<Unit> =
        apiCall { api.toggle2fa(Toggle2faRequest(enabled, method)) }.toUnit()

    suspend fun initTotp(): Outcome<TotpSetup> = apiCall { api.initTotp() }

    suspend fun confirmTotp(code: String): Outcome<TotpConfirmResponse> =
        apiCall { api.confirmTotp(TotpConfirmRequest(code.trim())) }

    suspend fun deactivateAccount(password: String): Outcome<Unit> =
        apiCall {
            val response = authApi.authDeactivateStudentAccount(GeneratedDeactivateAccountRequest(password = password))
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "authDeactivateStudentAccount: successful response with null body" }
        }.toUnit()

    suspend fun refresh(): Outcome<LoginResponse> {
        val refreshToken = tokenStore.currentRefreshToken()
            ?: return Outcome.Failure(CurrentStrings.value.errorSessionExpired, 401)
        val result = apiCall { api.refresh(RefreshSessionRequest(refreshToken)) }
        if (result is Outcome.Success) {
            result.data.token?.let {
                // The current contract makes refreshToken optional for a successful
                // rotation. Preserve the previous token when the server omits it.
                tokenStore.save(it, result.data.refreshToken ?: refreshToken, result.data.displayName, result.data.role)
            }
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
