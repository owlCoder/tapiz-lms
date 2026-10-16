package rs.tapizlabs.lms.admin.data.remote

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST
import retrofit2.http.Path
import rs.tapizlabs.lms.admin.data.model.AdminLoginRequest
import rs.tapizlabs.lms.admin.data.model.AdminLoginResult
import rs.tapizlabs.lms.admin.data.model.AdminTotpConfirmRequest
import rs.tapizlabs.lms.admin.data.model.AdminTotpConfirmResult
import rs.tapizlabs.lms.admin.data.model.AdminTotpSetupResult
import rs.tapizlabs.lms.admin.data.model.AdminVerify2faRequest

/**
 * Hand-written admin auth contract.
 *
 * Every request carries `x-tapiz-client: android-admin` ([AuthInterceptor]). With it, login and
 * 2FA completion return a rotating refresh token for `super_admin` (the web never gets one), so
 * [SessionAuthenticator] can renew the 8-hour access token instead of signing the admin out.
 * The refresh call itself is made by [SessionRefresher] on a client without the authenticator.
 *
 * Method bodies below are Retrofit `suspend fun` declarations (no body needed —
 * Retrofit generates the implementation).
 */
interface AdminAuthApi {

    /**
     * Public, unauthenticated health probe. Fired once when the auth flow
     * first composes (see `AuthScreen`) purely to warm the serverless
     * function before the admin finishes typing credentials — without it,
     * the very first real call (login or verify-2fa) eats the Vercel
     * cold-start latency and can time out, forcing a manual retry.
     */
    @GET("health")
    suspend fun warmUp(): Response<Unit>

    @POST("auth/login")
    suspend fun login(@Body body: AdminLoginRequest): Response<AdminLoginResult>

    @POST("auth/verify-2fa")
    suspend fun verify2fa(@Body body: AdminVerify2faRequest): Response<AdminLoginResult>

    /** Revokes one session family (sign-out). Best-effort: the local session is cleared regardless. */
    @DELETE("auth/sessions/{id}")
    suspend fun revokeSession(@Path("id") familyId: String): Response<Unit>

    @POST("auth/admin/totp/init")
    suspend fun initTotpSetup(@Header("Authorization") bearer: String): Response<AdminTotpSetupResult>

    @POST("auth/admin/totp/confirm")
    suspend fun confirmTotpSetup(
        @Header("Authorization") bearer: String,
        @Body body: AdminTotpConfirmRequest,
    ): Response<AdminTotpConfirmResult>
}
