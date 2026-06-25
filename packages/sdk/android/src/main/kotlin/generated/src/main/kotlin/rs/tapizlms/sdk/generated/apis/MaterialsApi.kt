package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.MaterialGetBySubjectGrouped200ResponseInner
import rs.tapizlms.sdk.generated.models.PostAttachmentDownload200Response

interface MaterialsApi {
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

}
