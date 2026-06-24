package rs.tapizlms.app.data.repository

import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.PostSummary
import rs.tapizlms.app.data.remote.TapizApi
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Subject posts (`GET /posts/subject/:subjectId`). For a student the backend
 * already filters to published, currently-visible posts, so the client renders
 * the list as-is. The per-subject list is cached briefly (it changes rarely);
 * attachment downloads are one-shot and resolve a fresh signed URL each time.
 */
@Singleton
class PostRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val listCache = TtlCache<Int, List<PostSummary>>(ttlMillis = 60_000)

    suspend fun posts(subjectId: Int): Outcome<List<PostSummary>> =
        listCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("posts:list:$subjectId", ListSerializer(PostSummary.serializer())) {
                apiCall { api.subjectPosts(subjectId) }
            }
        }

    /** Resolves the signed URL for a post attachment so the UI can open it externally. */
    suspend fun attachmentUrl(attachmentId: Int): Outcome<String> =
        when (val r = apiCall { api.postAttachmentUrl(attachmentId) }) {
            is Outcome.Success -> Outcome.Success(r.data.url)
            is Outcome.Failure -> r
        }

    override suspend fun clearCache() = listCache.clear()
}
