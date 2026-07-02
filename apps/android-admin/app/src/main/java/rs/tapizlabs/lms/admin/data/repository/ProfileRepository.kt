package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.AuthApi
import rs.tapizlms.sdk.generated.models.AuthGetAdminProfile200Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Wraps the generated [AuthApi] for the one contract-migrated admin auth
 * route this app needs (`GET auth/admin-profile`). Login/2FA/TOTP setup stay
 * on the hand-written `AdminAuthApi` (union response shapes) — see
 * `core/di/NetworkModule.kt`.
 */
@Singleton
class ProfileRepository @Inject constructor(
    private val api: AuthApi,
) {
    suspend fun getProfile(): Outcome<AuthGetAdminProfile200Response> = apiCall {
        requireNotNull(api.authGetAdminProfile().body()) { "Prazan odgovor sa servera." }
    }
}
