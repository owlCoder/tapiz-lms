package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.KnowledgeGradingQueue200ResponseInner
import rs.tapizlms.sdk.generated.models.KnowledgeMySubmission200Response
import rs.tapizlms.sdk.generated.models.KnowledgePracticalBySubject200ResponseInner
import rs.tapizlms.sdk.generated.models.KnowledgePracticalDetail200Response
import rs.tapizlms.sdk.generated.models.KnowledgeSubmissionGradeRequest
import rs.tapizlms.sdk.generated.models.KnowledgeSubmissionsList200ResponseInner
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.PostAttachmentDownload200Response

interface KnowledgeApi {
    /**
     * GET knowledge/practical/grading-queue
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<KnowledgeGradingQueue200ResponseInner>]
     */
    @GET("knowledge/practical/grading-queue")
    suspend fun knowledgeGradingQueue(): Response<kotlin.collections.List<KnowledgeGradingQueue200ResponseInner>>

    /**
     * GET knowledge/practical/{activityId}/my-submission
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
     * @param activityId 
     * @return [KnowledgeMySubmission200Response]
     */
    @GET("knowledge/practical/{activityId}/my-submission")
    suspend fun knowledgeMySubmission(@Path("activityId") activityId: kotlin.Int): Response<KnowledgeMySubmission200Response>

    /**
     * GET knowledge/practical/attachments/{attachmentId}/download
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param attachmentId 
     * @return [PostAttachmentDownload200Response]
     */
    @GET("knowledge/practical/attachments/{attachmentId}/download")
    suspend fun knowledgePracticalAttachmentDownload(@Path("attachmentId") attachmentId: kotlin.Int): Response<PostAttachmentDownload200Response>

    /**
     * GET knowledge/practical/subject/{subjectId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 500: Error
     *
     * @param subjectId 
     * @return [kotlin.collections.List<KnowledgePracticalBySubject200ResponseInner>]
     */
    @GET("knowledge/practical/subject/{subjectId}")
    suspend fun knowledgePracticalBySubject(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<KnowledgePracticalBySubject200ResponseInner>>

    /**
     * GET knowledge/practical/{activityId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param activityId 
     * @return [KnowledgePracticalDetail200Response]
     */
    @GET("knowledge/practical/{activityId}")
    suspend fun knowledgePracticalDetail(@Path("activityId") activityId: kotlin.Int): Response<KnowledgePracticalDetail200Response>

    /**
     * DELETE knowledge/practical/{activityId}/submit/{fileId}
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
     * @param activityId 
     * @param fileId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("knowledge/practical/{activityId}/submit/{fileId}")
    suspend fun knowledgeSubmissionFileDelete(@Path("activityId") activityId: kotlin.Int, @Path("fileId") fileId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET knowledge/practical/submission-files/{fileId}/download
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
     * @param fileId 
     * @return [PostAttachmentDownload200Response]
     */
    @GET("knowledge/practical/submission-files/{fileId}/download")
    suspend fun knowledgeSubmissionFileDownload(@Path("fileId") fileId: kotlin.Int): Response<PostAttachmentDownload200Response>

    /**
     * PATCH knowledge/practical/submissions/{submissionId}/grade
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
     * @param submissionId 
     * @param knowledgeSubmissionGradeRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("knowledge/practical/submissions/{submissionId}/grade")
    suspend fun knowledgeSubmissionGrade(@Path("submissionId") submissionId: kotlin.Int, @Body knowledgeSubmissionGradeRequest: KnowledgeSubmissionGradeRequest): Response<NotificationMarkAllRead200Response>

    /**
     * GET knowledge/practical/{activityId}/submissions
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
     * @param activityId 
     * @return [kotlin.collections.List<KnowledgeSubmissionsList200ResponseInner>]
     */
    @GET("knowledge/practical/{activityId}/submissions")
    suspend fun knowledgeSubmissionsList(@Path("activityId") activityId: kotlin.Int): Response<kotlin.collections.List<KnowledgeSubmissionsList200ResponseInner>>

}
