package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthChangePasswordRequest
import rs.tapizlms.sdk.generated.models.AuthDeactivateStudentAccountRequest
import rs.tapizlms.sdk.generated.models.AuthGetAdminProfile200Response
import rs.tapizlms.sdk.generated.models.AuthGetStudentEmailPreferences200Response
import rs.tapizlms.sdk.generated.models.AuthGetStudentProfile200Response
import rs.tapizlms.sdk.generated.models.AuthListActiveSessions200ResponseInner
import rs.tapizlms.sdk.generated.models.AuthLogin200Response
import rs.tapizlms.sdk.generated.models.AuthLoginRequest
import rs.tapizlms.sdk.generated.models.AuthRefreshRequest
import rs.tapizlms.sdk.generated.models.AuthRegister201Response
import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.AuthRegisterRequest
import rs.tapizlms.sdk.generated.models.AuthRequestPasswordResetRequest
import rs.tapizlms.sdk.generated.models.AuthSignInHistory200ResponseInner
import rs.tapizlms.sdk.generated.models.AuthToggle2faRequest
import rs.tapizlms.sdk.generated.models.AuthTwoFAStatus200Response
import rs.tapizlms.sdk.generated.models.AuthUpdateStudentEmailPreferencesRequest
import rs.tapizlms.sdk.generated.models.AuthUpdateStudentProfileRequest
import rs.tapizlms.sdk.generated.models.AuthVerify2faRequest

interface AuthApi {
    /**
     * POST auth/change-password
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @param authChangePasswordRequest 
     * @return [AuthRegister201Response]
     */
    @POST("auth/change-password")
    suspend fun authChangePassword(@Body authChangePasswordRequest: AuthChangePasswordRequest): Response<AuthRegister201Response>

    /**
     * POST auth/deactivate-student-account
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @param authDeactivateStudentAccountRequest 
     * @return [AuthRegister201Response]
     */
    @POST("auth/deactivate-student-account")
    suspend fun authDeactivateStudentAccount(@Body authDeactivateStudentAccountRequest: AuthDeactivateStudentAccountRequest): Response<AuthRegister201Response>

    /**
     * GET auth/admin-profile
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *
     * @return [AuthGetAdminProfile200Response]
     */
    @GET("auth/admin-profile")
    suspend fun authGetAdminProfile(): Response<AuthGetAdminProfile200Response>

    /**
     * GET auth/student-email-preferences
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *
     * @return [AuthGetStudentEmailPreferences200Response]
     */
    @GET("auth/student-email-preferences")
    suspend fun authGetStudentEmailPreferences(): Response<AuthGetStudentEmailPreferences200Response>

    /**
     * GET auth/student-profile
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *
     * @return [AuthGetStudentProfile200Response]
     */
    @GET("auth/student-profile")
    suspend fun authGetStudentProfile(): Response<AuthGetStudentProfile200Response>

    /**
     * GET auth/sessions
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *
     * @return [kotlin.collections.List<AuthListActiveSessions200ResponseInner>]
     */
    @GET("auth/sessions")
    suspend fun authListActiveSessions(): Response<kotlin.collections.List<AuthListActiveSessions200ResponseInner>>

    /**
     * POST auth/login
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *
     * @param authLoginRequest 
     * @return [AuthLogin200Response]
     */
    @POST("auth/login")
    suspend fun authLogin(@Body authLoginRequest: AuthLoginRequest): Response<AuthLogin200Response>

    /**
     * POST auth/refresh
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *
     * @param authRefreshRequest 
     * @return [AuthLogin200Response]
     */
    @POST("auth/refresh")
    suspend fun authRefresh(@Body authRefreshRequest: AuthRefreshRequest): Response<AuthLogin200Response>

    /**
     * POST auth/register
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 409: Error
     *
     * @param authRegisterRequest 
     * @return [AuthRegister201Response]
     */
    @POST("auth/register")
    suspend fun authRegister(@Body authRegisterRequest: AuthRegisterRequest): Response<AuthRegister201Response>

    /**
     * POST auth/request-password-reset
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *
     * @param authRequestPasswordResetRequest 
     * @return [AuthRegister201Response]
     */
    @POST("auth/request-password-reset")
    suspend fun authRequestPasswordReset(@Body authRequestPasswordResetRequest: AuthRequestPasswordResetRequest): Response<AuthRegister201Response>

    /**
     * DELETE auth/sessions/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @param id 
     * @return [AuthRegister201Response]
     */
    @DELETE("auth/sessions/{id}")
    suspend fun authRevokeActiveSession(@Path("id") id: java.util.UUID): Response<AuthRegister201Response>

    /**
     * POST auth/sessions/revoke-others
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @return [AuthRegister201Response]
     */
    @POST("auth/sessions/revoke-others")
    suspend fun authRevokeOtherActiveSessions(): Response<AuthRegister201Response>

    /**
     * GET auth/sign-ins
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<AuthSignInHistory200ResponseInner>]
     */
    @GET("auth/sign-ins")
    suspend fun authSignInHistory(): Response<kotlin.collections.List<AuthSignInHistory200ResponseInner>>

    /**
     * POST auth/toggle-2fa
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @param authToggle2faRequest 
     * @return [AuthRegister201Response]
     */
    @POST("auth/toggle-2fa")
    suspend fun authToggle2fa(@Body authToggle2faRequest: AuthToggle2faRequest): Response<AuthRegister201Response>

    /**
     * GET auth/2fa-status
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *
     * @return [AuthTwoFAStatus200Response]
     */
    @GET("auth/2fa-status")
    suspend fun authTwoFAStatus(): Response<AuthTwoFAStatus200Response>

    /**
     * PATCH auth/student-email-preferences
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @param authUpdateStudentEmailPreferencesRequest 
     * @return [AuthRegister201Response]
     */
    @PATCH("auth/student-email-preferences")
    suspend fun authUpdateStudentEmailPreferences(@Body authUpdateStudentEmailPreferencesRequest: AuthUpdateStudentEmailPreferencesRequest): Response<AuthRegister201Response>

    /**
     * PATCH auth/student-profile
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *
     * @param authUpdateStudentProfileRequest 
     * @return [AuthRegister201Response]
     */
    @PATCH("auth/student-profile")
    suspend fun authUpdateStudentProfile(@Body authUpdateStudentProfileRequest: AuthUpdateStudentProfileRequest): Response<AuthRegister201Response>

    /**
     * POST auth/verify-2fa
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *
     * @param authVerify2faRequest 
     * @return [AuthLogin200Response]
     */
    @POST("auth/verify-2fa")
    suspend fun authVerify2fa(@Body authVerify2faRequest: AuthVerify2faRequest): Response<AuthLogin200Response>

}
