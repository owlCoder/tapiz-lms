package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.PostAttachmentDownload200Response
import rs.tapizlms.sdk.generated.models.PostCreate201Response
import rs.tapizlms.sdk.generated.models.PostCreateRequest
import rs.tapizlms.sdk.generated.models.PostGetById200Response
import rs.tapizlms.sdk.generated.models.PostListBySubject200Response
import rs.tapizlms.sdk.generated.models.PostUpdateRequest
import rs.tapizlms.sdk.generated.models.PostVotePoll200Response
import rs.tapizlms.sdk.generated.models.PostVotePollRequest

interface PostsApi {
    /**
     * GET posts/attachments/{attachmentId}/download
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param attachmentId 
     * @return [PostAttachmentDownload200Response]
     */
    @GET("posts/attachments/{attachmentId}/download")
    suspend fun postAttachmentDownload(@Path("attachmentId") attachmentId: kotlin.Int): Response<PostAttachmentDownload200Response>

    /**
     * POST posts/subject/{subjectId}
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
     * @param postCreateRequest 
     * @return [PostCreate201Response]
     */
    @POST("posts/subject/{subjectId}")
    suspend fun postCreate(@Path("subjectId") subjectId: kotlin.Int, @Body postCreateRequest: PostCreateRequest): Response<PostCreate201Response>

    /**
     * DELETE posts/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("posts/{id}")
    suspend fun postDelete(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET posts/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @return [PostGetById200Response]
     */
    @GET("posts/{id}")
    suspend fun postGetById(@Path("id") id: kotlin.Int): Response<PostGetById200Response>

    /**
     * GET posts/subject/{subjectId}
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
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 10)
     * @return [PostListBySubject200Response]
     */
    @GET("posts/subject/{subjectId}")
    suspend fun postListBySubject(@Path("subjectId") subjectId: kotlin.Int, @Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 10): Response<PostListBySubject200Response>

    /**
     * PATCH posts/{id}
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
     * @param postUpdateRequest 
     * @return [PostCreate201Response]
     */
    @PATCH("posts/{id}")
    suspend fun postUpdate(@Path("id") id: kotlin.Int, @Body postUpdateRequest: PostUpdateRequest): Response<PostCreate201Response>

    /**
     * POST posts/{id}/poll/vote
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
     * @param postVotePollRequest 
     * @return [PostVotePoll200Response]
     */
    @POST("posts/{id}/poll/vote")
    suspend fun postVotePoll(@Path("id") id: kotlin.Int, @Body postVotePollRequest: PostVotePollRequest): Response<PostVotePoll200Response>

}
