package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.LicenseAdminActivateRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminExtendRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminIssue201Response
import rs.tapizlms.sdk.generated.models.LicenseAdminIssueRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner
import rs.tapizlms.sdk.generated.models.LicenseAdminRevokeRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminSendRequest

interface LicenseAdminApi {
    /**
     * POST admin/licenses/activate
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param licenseAdminActivateRequest 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/activate")
    suspend fun licenseAdminActivate(@Body licenseAdminActivateRequest: LicenseAdminActivateRequest): Response<LicenseAdminIssue201Response>

    /**
     * POST admin/licenses/{id}/deactivate
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/{id}/deactivate")
    suspend fun licenseAdminDeactivate(@Path("id") id: kotlin.Int): Response<LicenseAdminIssue201Response>

    /**
     * DELETE admin/licenses/{id}
     * 
     * 
     * Responses:
     *  - 204: No content
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *
     * @param id 
     * @return [Unit]
     */
    @DELETE("admin/licenses/{id}")
    suspend fun licenseAdminDelete(@Path("id") id: kotlin.Int): Response<Unit>

    /**
     * POST admin/licenses/{id}/extend
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @param licenseAdminExtendRequest 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/{id}/extend")
    suspend fun licenseAdminExtend(@Path("id") id: kotlin.Int, @Body licenseAdminExtendRequest: LicenseAdminExtendRequest): Response<LicenseAdminIssue201Response>

    /**
     * GET admin/licenses/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @return [LicenseAdminList200ResponseInner]
     */
    @GET("admin/licenses/{id}")
    suspend fun licenseAdminGet(@Path("id") id: kotlin.Int): Response<LicenseAdminList200ResponseInner>

    /**
     * POST admin/licenses
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param licenseAdminIssueRequest 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses")
    suspend fun licenseAdminIssue(@Body licenseAdminIssueRequest: LicenseAdminIssueRequest): Response<LicenseAdminIssue201Response>


    /**
    * enum for parameter status
    */
    @Serializable
    enum class StatusLicenseAdminList(val value: kotlin.String) {
        @SerialName(value = "unused") unused("unused"),
        @SerialName(value = "active") active("active"),
        @SerialName(value = "revoked") revoked("revoked"),
        @SerialName(value = "expired") expired("expired"),
        @SerialName(value = "deactivated") deactivated("deactivated")
    }


    /**
    * enum for parameter plan
    */
    @Serializable
    enum class PlanLicenseAdminList(val value: kotlin.String) {
        @SerialName(value = "starter") starter("starter"),
        @SerialName(value = "pro") pro("pro"),
        @SerialName(value = "institution") institution("institution")
    }

    /**
     * GET admin/licenses
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param status  (optional)
     * @param plan  (optional)
     * @param isTrial  (optional)
     * @param search  (optional)
     * @return [kotlin.collections.List<LicenseAdminList200ResponseInner>]
     */
    @GET("admin/licenses")
    suspend fun licenseAdminList(@Query("status") status: StatusLicenseAdminList? = null, @Query("plan") plan: PlanLicenseAdminList? = null, @Query("isTrial") isTrial: kotlin.Boolean? = null, @Query("search") search: kotlin.String? = null): Response<kotlin.collections.List<LicenseAdminList200ResponseInner>>

    /**
     * POST admin/licenses/{id}/reactivate
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/{id}/reactivate")
    suspend fun licenseAdminReactivate(@Path("id") id: kotlin.Int): Response<LicenseAdminIssue201Response>

    /**
     * POST admin/licenses/{id}/revoke
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @param licenseAdminRevokeRequest 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/{id}/revoke")
    suspend fun licenseAdminRevoke(@Path("id") id: kotlin.Int, @Body licenseAdminRevokeRequest: LicenseAdminRevokeRequest): Response<LicenseAdminIssue201Response>

    /**
     * POST admin/licenses/{id}/send
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @param licenseAdminSendRequest 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/{id}/send")
    suspend fun licenseAdminSend(@Path("id") id: kotlin.Int, @Body licenseAdminSendRequest: LicenseAdminSendRequest): Response<LicenseAdminIssue201Response>

    /**
     * POST admin/licenses/{id}/upgrade
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @param licenseAdminIssueRequest 
     * @return [LicenseAdminIssue201Response]
     */
    @POST("admin/licenses/{id}/upgrade")
    suspend fun licenseAdminUpgrade(@Path("id") id: kotlin.Int, @Body licenseAdminIssueRequest: LicenseAdminIssueRequest): Response<LicenseAdminIssue201Response>

}
