package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.MaterialCreate201Response
import rs.tapizlms.sdk.generated.models.MaterialCreateRequest
import rs.tapizlms.sdk.generated.models.MaterialGetById200Response
import rs.tapizlms.sdk.generated.models.MaterialGetBySubject200Response
import rs.tapizlms.sdk.generated.models.MaterialGetBySubjectGrouped200ResponseInner
import rs.tapizlms.sdk.generated.models.MaterialUpdateRequest
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.PostAttachmentDownload200Response

interface MaterialsApi {
    /**
     * POST materials/subject/{subjectId}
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
     * @param subjectId 
     * @param materialCreateRequest 
     * @return [MaterialCreate201Response]
     */
    @POST("materials/subject/{subjectId}")
    suspend fun materialCreate(@Path("subjectId") subjectId: kotlin.Int, @Body materialCreateRequest: MaterialCreateRequest): Response<MaterialCreate201Response>

    /**
     * DELETE materials/{id}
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
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("materials/{id}")
    suspend fun materialDelete(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE materials/{id}/attachments/{attachmentId}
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
     * @param attachmentId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("materials/{id}/attachments/{attachmentId}")
    suspend fun materialDeleteAttachment(@Path("id") id: kotlin.Int, @Path("attachmentId") attachmentId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET materials/attachments/{attachmentId}/download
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
     * @param attachmentId 
     * @return [PostAttachmentDownload200Response]
     */
    @GET("materials/attachments/{attachmentId}/download")
    suspend fun materialGetAttachmentDownloadUrl(@Path("attachmentId") attachmentId: kotlin.Int): Response<PostAttachmentDownload200Response>

    /**
     * GET materials/{id}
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
     * @return [MaterialGetById200Response]
     */
    @GET("materials/{id}")
    suspend fun materialGetById(@Path("id") id: kotlin.Int): Response<MaterialGetById200Response>

    /**
     * GET materials/subject/{subjectId}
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
     * @param subjectId 
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 10)
     * @return [MaterialGetBySubject200Response]
     */
    @GET("materials/subject/{subjectId}")
    suspend fun materialGetBySubject(@Path("subjectId") subjectId: kotlin.Int, @Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 10): Response<MaterialGetBySubject200Response>

    /**
     * GET materials/subject/{subjectId}/grouped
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
     * @param subjectId 
     * @return [kotlin.collections.List<MaterialGetBySubjectGrouped200ResponseInner>]
     */
    @GET("materials/subject/{subjectId}/grouped")
    suspend fun materialGetBySubjectGrouped(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<MaterialGetBySubjectGrouped200ResponseInner>>

    /**
     * PATCH materials/{id}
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
     * @param materialUpdateRequest 
     * @return [MaterialCreate201Response]
     */
    @PATCH("materials/{id}")
    suspend fun materialUpdate(@Path("id") id: kotlin.Int, @Body materialUpdateRequest: MaterialUpdateRequest): Response<MaterialCreate201Response>

}
