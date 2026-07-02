package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.PlanAdminCreateRequest
import rs.tapizlms.sdk.generated.models.PlanAdminList200ResponseInner
import rs.tapizlms.sdk.generated.models.PlanAdminUpdateRequest

interface PlanAdminApi {
    /**
     * POST admin/plans
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param planAdminCreateRequest 
     * @return [PlanAdminList200ResponseInner]
     */
    @POST("admin/plans")
    suspend fun planAdminCreate(@Body planAdminCreateRequest: PlanAdminCreateRequest): Response<PlanAdminList200ResponseInner>

    /**
     * GET admin/plans/{id}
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
     * @return [PlanAdminList200ResponseInner]
     */
    @GET("admin/plans/{id}")
    suspend fun planAdminGet(@Path("id") id: kotlin.Int): Response<PlanAdminList200ResponseInner>

    /**
     * GET admin/plans
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<PlanAdminList200ResponseInner>]
     */
    @GET("admin/plans")
    suspend fun planAdminList(): Response<kotlin.collections.List<PlanAdminList200ResponseInner>>

    /**
     * PUT admin/plans/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @param planAdminUpdateRequest 
     * @return [PlanAdminList200ResponseInner]
     */
    @PUT("admin/plans/{id}")
    suspend fun planAdminUpdate(@Path("id") id: kotlin.Int, @Body planAdminUpdateRequest: PlanAdminUpdateRequest): Response<PlanAdminList200ResponseInner>

}
