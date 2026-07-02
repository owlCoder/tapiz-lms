package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.NewsApi
import rs.tapizlms.sdk.generated.models.NewsCreateRequest
import rs.tapizlms.sdk.generated.models.NewsListPublic200ResponseInner
import rs.tapizlms.sdk.generated.models.NewsUpdateRequest
import javax.inject.Inject
import javax.inject.Singleton

/** Wraps [NewsApi] — admin CRUD over the news/announcements feed. */
@Singleton
class NewsRepository @Inject constructor(
    private val api: NewsApi,
) {
    suspend fun listAll(): Outcome<List<NewsListPublic200ResponseInner>> = apiCall {
        api.newsListAll().body().orEmpty()
    }

    suspend fun create(body: NewsCreateRequest): Outcome<NewsListPublic200ResponseInner> = apiCall {
        requireNotNull(api.newsCreate(body).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun update(id: Int, body: NewsUpdateRequest): Outcome<NewsListPublic200ResponseInner> = apiCall {
        requireNotNull(api.newsUpdate(id, body).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun delete(id: Int): Outcome<Unit> = apiCall {
        api.newsDelete(id)
    }.toUnit()
}
