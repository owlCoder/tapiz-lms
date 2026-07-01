package rs.tapizlabs.lms.data.repository

import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.NewsPost
import rs.tapizlabs.lms.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlms.sdk.generated.apis.NewsApi
import rs.tapizlms.sdk.generated.models.NewsListPublic200ResponseInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Ecosystem news (`GET /news/public`). Rarely changes, so it's cached for a few
 * minutes — the Home preview and the full News screen share the same fetch.
 *
 * Uses the generated `NewsApi` (RouteContract pilot, see `apps/api/MIGRATIONPLAN.md`) instead of
 * the hand-written `TapizApi.publicNews()`. The generated wire DTO is strict (all fields
 * required); it's mapped onto the app's existing tolerant [NewsPost] so UI/domain code and the
 * offline cache shape are unchanged.
 */
@Singleton
class NewsRepository @Inject constructor(
    private val api: NewsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val cache = TtlCache<String, List<NewsPost>>(ttlMillis = 5 * 60_000)

    suspend fun news(): Outcome<List<NewsPost>> =
        cache.getOrLoad("public") {
            offlineCache.getOrFetch("news:public", ListSerializer(NewsPost.serializer())) {
                apiCall {
                    // Generated client methods return `Response<T>` (unlike `TapizApi`, which
                    // returns `T` directly and lets Retrofit throw `HttpException` itself) — a
                    // non-2xx must be raised explicitly so `apiCall` can still map it to a
                    // friendly `Outcome.Failure` instead of silently becoming an empty list.
                    val response = api.newsListPublic()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "newsListPublic: successful response with null body" }
                        .map(::toNewsPost)
                }
            }
        }

    override suspend fun clearCache() = cache.clear()
}

private fun toNewsPost(row: NewsListPublic200ResponseInner): NewsPost = NewsPost(
    id = row.id,
    title = row.title,
    summary = row.summary,
    contentMarkdown = row.contentMarkdown,
    type = row.type.value,
    published = row.published,
    publishedAt = row.publishedAt,
    createdAt = row.createdAt,
)
