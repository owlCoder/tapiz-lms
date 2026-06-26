package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.FormCreate201Response
import rs.tapizlms.sdk.generated.models.FormCreateRequest
import rs.tapizlms.sdk.generated.models.FormGetForAssistant200Response
import rs.tapizlms.sdk.generated.models.FormGetResponseStats200Response
import rs.tapizlms.sdk.generated.models.FormListForAssistant200ResponseInner
import rs.tapizlms.sdk.generated.models.FormListOpenForSubject200ResponseInner
import rs.tapizlms.sdk.generated.models.FormUpdateRequest
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response

interface FormsApi {
    /**
     * POST forms
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param formCreateRequest 
     * @return [FormCreate201Response]
     */
    @POST("forms")
    suspend fun formCreate(@Body formCreateRequest: FormCreateRequest): Response<FormCreate201Response>

    /**
     * DELETE forms/{id}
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
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("forms/{id}")
    suspend fun formDelete(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET forms/{id}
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
     * @return [FormGetForAssistant200Response]
     */
    @GET("forms/{id}")
    suspend fun formGetForAssistant(@Path("id") id: kotlin.Int): Response<FormGetForAssistant200Response>

    /**
     * GET forms/{id}/response-stats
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
     * @return [FormGetResponseStats200Response]
     */
    @GET("forms/{id}/response-stats")
    suspend fun formGetResponseStats(@Path("id") id: kotlin.Int): Response<FormGetResponseStats200Response>

    /**
     * GET forms
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<FormListForAssistant200ResponseInner>]
     */
    @GET("forms")
    suspend fun formListForAssistant(): Response<kotlin.collections.List<FormListForAssistant200ResponseInner>>

    /**
     * GET forms/subject/{subjectId}/open
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param subjectId 
     * @return [kotlin.collections.List<FormListOpenForSubject200ResponseInner>]
     */
    @GET("forms/subject/{subjectId}/open")
    suspend fun formListOpenForSubject(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<FormListOpenForSubject200ResponseInner>>

    /**
     * PUT forms/{id}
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
     * @param formUpdateRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PUT("forms/{id}")
    suspend fun formUpdate(@Path("id") id: kotlin.Int, @Body formUpdateRequest: FormUpdateRequest): Response<NotificationMarkAllRead200Response>

}
