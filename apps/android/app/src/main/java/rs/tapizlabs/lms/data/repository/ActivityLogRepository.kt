package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.ActivityLogEntry
import rs.tapizlabs.lms.data.model.ActivityLogPage
import rs.tapizlms.sdk.generated.apis.ActivityLogApi
import rs.tapizlms.sdk.generated.models.ActivityLogMy200Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Assistant's own recent-activity feed — `GET /activity-log/my`, server-paginated.
 * Keyed cache by (days, page, limit): a single-slot cache would return stale data
 * for a different page. Short TTL (30s, matches web) since this is closer to "live"
 * than the report aggregates.
 */
@Singleton
class ActivityLogRepository @Inject constructor(
    private val api: ActivityLogApi,
) : ClearableCache {
    private val cache = TtlCache<Triple<Int, Int, Int>, ActivityLogPage>(ttlMillis = 30_000)

    suspend fun my(days: Int = 7, page: Int = 1, limit: Int = 5): Outcome<ActivityLogPage> =
        cache.getOrLoad(Triple(days, page, limit)) {
            apiCall {
                val response = api.activityLogMy(days, page, limit)
                if (!response.isSuccessful) throw HttpException(response)
                toActivityLogPage(requireNotNull(response.body()) { "activityLogMy: successful response with null body" })
            }
        }

    override suspend fun clearCache() = cache.clear()
}

private fun toActivityLogPage(row: ActivityLogMy200Response): ActivityLogPage = ActivityLogPage(
    data = row.data.map {
        ActivityLogEntry(
            id = it.id,
            assistantId = it.assistantId,
            facultyId = it.facultyId,
            subjectId = it.subjectId,
            entity = it.entity.value,
            action = it.action.value,
            entityId = it.entityId,
            entityTitle = it.entityTitle,
            createdAt = it.createdAt,
        )
    },
    total = row.total,
    page = row.page,
    limit = row.limit,
    totalPages = row.totalPages,
)
