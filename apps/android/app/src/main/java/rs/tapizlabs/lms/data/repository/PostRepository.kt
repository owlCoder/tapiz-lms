package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import rs.tapizlabs.lms.data.model.PostDetail
import rs.tapizlabs.lms.data.model.PostPage
import rs.tapizlms.sdk.generated.models.PostCreateRequest
import rs.tapizlms.sdk.generated.models.PostUpdateRequest
import rs.tapizlms.sdk.generated.models.PostVotePollRequest
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.PostAttachment
import rs.tapizlabs.lms.data.model.PostSummary
import rs.tapizlms.sdk.generated.apis.PostsApi
import rs.tapizlms.sdk.generated.models.PostListBySubject200ResponseDataInner
import rs.tapizlms.sdk.generated.models.PostListBySubject200ResponseDataInnerAttachmentsInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Subject posts (`GET /posts/subject/:subjectId`). For a student the backend
 * already filters to published, currently-visible posts, so the client renders
 * the list as-is. The per-subject list is cached briefly (it changes rarely);
 * attachment downloads are one-shot and resolve a fresh signed URL each time.
 *
 * Uses the generated `PostsApi` (RouteContract Phase 17 — see
 * `apps/api/MIGRATIONPLAN.md`) instead of the hand-written `TapizApi` methods. The
 * generated wire DTOs are strict; they're mapped onto the app's existing tolerant
 * [PostSummary]/[PostAttachment] models so UI/domain code and the offline cache
 * shape are unchanged. Page size is pinned to 50 to match the prior hand-written
 * default (the generated client's own default is 10).
 */
@Singleton
class PostRepository @Inject constructor(
    private val api: PostsApi,
    private val json: Json,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val listCache = TtlCache<Int, List<PostSummary>>(ttlMillis = 60_000)

    suspend fun posts(subjectId: Int): Outcome<List<PostSummary>> =
        listCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("posts:list:$subjectId", ListSerializer(PostSummary.serializer())) {
                apiCall {
                    val response = api.postListBySubject(subjectId, page = 1, limit = 50)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "postListBySubject: successful response with null body" }
                        .data.map(::toPostSummary)
                }
            }
        }

    suspend fun page(subjectId: Int, page: Int): Outcome<PostPage> = apiCall {
        val response = api.postListBySubject(subjectId, page = page, limit = 20)
        if (!response.isSuccessful) throw HttpException(response)
        val body = requireNotNull(response.body())
        PostPage(body.data.map(::toPostSummary), body.page, body.totalPages)
    }
    suspend fun detail(id: Int): Outcome<PostDetail> = apiCall {
        val response = api.postGetById(id)
        if (!response.isSuccessful) throw HttpException(response)
        json.decodeFromString<PostDetail>(json.encodeToString(requireNotNull(response.body())))
    }
    suspend fun save(subjectId: Int, id: Int?, title: String, content: String, published: Boolean): Outcome<Int> = apiCall {
        val response = if (id == null) api.postCreate(subjectId, PostCreateRequest(title.trim(), content, isPublished = published))
        else api.postUpdate(id, PostUpdateRequest(title = title.trim(), content = content, isPublished = published))
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()).id
    }.also { if (it is Outcome.Success) invalidate(subjectId) }
    suspend fun publish(subjectId: Int, id: Int, published: Boolean): Outcome<Unit> = apiCall {
        val response = api.postUpdate(id, PostUpdateRequest(isPublished = published))
        if (!response.isSuccessful) throw HttpException(response)
    }.toUnit().also { if (it is Outcome.Success) invalidate(subjectId) }
    suspend fun pin(subjectId: Int, id: Int, pinned: Boolean): Outcome<Unit> = apiCall {
        val response = api.postUpdate(id, PostUpdateRequest(pinned = pinned))
        if (!response.isSuccessful) throw HttpException(response)
    }.toUnit().also { if (it is Outcome.Success) invalidate(subjectId) }
    suspend fun delete(subjectId: Int, id: Int): Outcome<Unit> = apiCall {
        val response = api.postDelete(id)
        if (!response.isSuccessful) throw HttpException(response)
    }.toUnit().also { if (it is Outcome.Success) invalidate(subjectId) }
    suspend fun vote(id: Int, optionId: Int): Outcome<Unit> = apiCall {
        val response = api.postVotePoll(id, PostVotePollRequest(optionId))
        if (!response.isSuccessful) throw HttpException(response)
    }.toUnit()
    private suspend fun invalidate(subjectId: Int) {
        listCache.invalidate(subjectId)
        offlineCache.invalidate("posts:list:$subjectId")
    }

    /** Resolves the signed URL for a post attachment so the UI can open it externally. */
    suspend fun attachmentUrl(attachmentId: Int): Outcome<String> =
        apiCall {
            val response = api.postAttachmentDownload(attachmentId)
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "postAttachmentDownload: successful response with null body" }.url
        }

    override suspend fun clearCache() = listCache.clear()
}

private fun toPostSummary(row: PostListBySubject200ResponseDataInner): PostSummary = PostSummary(
    id = row.id,
    title = row.title,
    contentPreview = row.contentPreview,
    isPublished = row.isPublished,
    subject_id = row.subjectId,
    assistant_id = row.assistantId,
    attachmentCount = row.attachmentCount,
    attachments = row.attachments.map(::toPostAttachment),
    publishAt = row.publishAt,
    expiresAt = row.expiresAt,
    lockAfter = row.lockAfter,
    createdAt = row.createdAt,
    updatedAt = row.updatedAt,
)

private fun toPostAttachment(row: PostListBySubject200ResponseDataInnerAttachmentsInner): PostAttachment = PostAttachment(
    id = row.id,
    post_id = row.postId,
    fileId = row.fileId,
    fileName = row.fileName,
    mimeType = row.mimeType,
    size = row.propertySize.toLong(),
    uploadedAt = row.uploadedAt,
)
