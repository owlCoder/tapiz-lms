package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.WeekItem
import rs.tapizlms.sdk.generated.apis.AgendaApi
import java.time.LocalDate
import java.time.ZoneId
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AgendaRepository @Inject constructor(private val api: AgendaApi, private val offline: OfflineCache) : ClearableCache {
    private val cache = TtlCache<String, List<WeekItem>>(ttlMillis = 60_000)
    suspend fun week(refresh: Boolean = false): Outcome<List<WeekItem>> {
        val zone = ZoneId.systemDefault()
        val day = LocalDate.now(zone)
        val key = "$day:$zone"
        if (refresh) cache.invalidate(key)
        return cache.getOrLoad(key) {
            offline.getOrFetch("agenda:$key", ListSerializer(WeekItem.serializer())) {
                apiCall {
                    val response = api.agendaMy(day.atStartOfDay(zone).toOffsetDateTime(), day.plusDays(7).atStartOfDay(zone).toOffsetDateTime())
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()).items.map {
                        WeekItem(it.id, it.kind.value, it.title, it.subjectId, it.subjectName, it.startsAt, it.endsAt, it.status.value,
                            it.location, it.target.type.value, it.target.entityId, it.target.subjectId)
                    }.sortedBy { it.startsAt }
                }
            }
        }
    }
    override suspend fun clearCache() { cache.clear() }
}
