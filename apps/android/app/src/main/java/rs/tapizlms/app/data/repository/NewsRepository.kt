package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.NewsPost
import rs.tapizlms.app.data.remote.TapizApi
import rs.tapizlms.app.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Ecosystem news (`GET /news/public`). Rarely changes, so it's cached for a few
 * minutes — the Home preview and the full News screen share the same fetch.
 */
@Singleton
class NewsRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val cache = TtlCache<String, List<NewsPost>>(ttlMillis = 5 * 60_000)

    suspend fun news(): Outcome<List<NewsPost>> =
        cache.getOrLoad("public") {
            offlineCache.getOrFetch("news:public", ListSerializer(NewsPost.serializer())) {
                apiCall { api.publicNews() }
            }
        }

    override suspend fun clearCache() = cache.clear()
}
