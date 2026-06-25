package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.DocumentFolderUpdate200Response
import rs.tapizlms.sdk.generated.models.DocumentFolderUpdateRequest
import rs.tapizlms.sdk.generated.models.DocumentTree200Response
import rs.tapizlms.sdk.generated.models.DocumentUpdate200Response
import rs.tapizlms.sdk.generated.models.DocumentUpdateRequest
import rs.tapizlms.sdk.generated.models.NotificationUnreadCount200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetSetCell200Response

interface DocumentsApi {
    /**
     * DELETE documents/{id}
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
     * @return [ScoreSheetSetCell200Response]
     */
    @DELETE("documents/{id}")
    suspend fun documentDelete(@Path("id") id: kotlin.Int): Response<ScoreSheetSetCell200Response>

    /**
     * DELETE document-folders/{id}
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
     * @return [ScoreSheetSetCell200Response]
     */
    @DELETE("document-folders/{id}")
    suspend fun documentFolderDelete(@Path("id") id: kotlin.Int): Response<ScoreSheetSetCell200Response>

    /**
     * PATCH document-folders/{id}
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
     * @param documentFolderUpdateRequest 
     * @return [DocumentFolderUpdate200Response]
     */
    @PATCH("document-folders/{id}")
    suspend fun documentFolderUpdate(@Path("id") id: kotlin.Int, @Body documentFolderUpdateRequest: DocumentFolderUpdateRequest): Response<DocumentFolderUpdate200Response>

    /**
     * POST documents/shared/seen
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [ScoreSheetSetCell200Response]
     */
    @POST("documents/shared/seen")
    suspend fun documentMarkSharesSeen(): Response<ScoreSheetSetCell200Response>

    /**
     * GET documents/subject/{subjectId}/tree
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
     * @return [DocumentTree200Response]
     */
    @GET("documents/subject/{subjectId}/tree")
    suspend fun documentTree(@Path("subjectId") subjectId: kotlin.Int): Response<DocumentTree200Response>

    /**
     * GET documents/shared/unseen-count
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [NotificationUnreadCount200Response]
     */
    @GET("documents/shared/unseen-count")
    suspend fun documentUnseenCount(): Response<NotificationUnreadCount200Response>

    /**
     * PATCH documents/{id}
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
     * @param documentUpdateRequest 
     * @return [DocumentUpdate200Response]
     */
    @PATCH("documents/{id}")
    suspend fun documentUpdate(@Path("id") id: kotlin.Int, @Body documentUpdateRequest: DocumentUpdateRequest): Response<DocumentUpdate200Response>

}
