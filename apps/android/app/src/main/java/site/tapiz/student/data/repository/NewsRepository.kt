package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.NewsPost
import site.tapiz.student.data.remote.TapizApi
import site.tapiz.student.data.local.OfflineCache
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
) {
    private val cache = TtlCache<String, List<NewsPost>>(ttlMillis = 5 * 60_000)

    suspend fun news(): Outcome<List<NewsPost>> =
        cache.getOrLoad("public") {
            offlineCache.getOrFetch("news:public", ListSerializer(NewsPost.serializer())) {
                apiCall { api.publicNews() }
            }
        }

    suspend fun clearCache() = cache.clear()
}
