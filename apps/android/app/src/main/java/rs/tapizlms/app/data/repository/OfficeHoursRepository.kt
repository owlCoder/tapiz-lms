package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.OfficeHoursBooking
import rs.tapizlms.app.data.model.OfficeHoursSlot
import rs.tapizlms.app.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlms.sdk.generated.apis.OfficeHoursApi
import rs.tapizlms.sdk.generated.models.OfficeHoursBookSlot201Response
import rs.tapizlms.sdk.generated.models.OfficeHoursBookSlotRequest
import rs.tapizlms.sdk.generated.models.OfficeHoursBySubject200ResponseInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Uses the generated `OfficeHoursApi` (RouteContract Phase 7, student routes only — see
 * `apps/api/MIGRATIONPLAN.md`) instead of the hand-written `TapizApi` methods. The generated wire
 * DTOs are strict (all non-optional fields required); they're mapped onto the app's existing
 * tolerant [OfficeHoursSlot]/[OfficeHoursBooking] models so UI/domain code and the offline cache
 * shape are unchanged.
 */
@Singleton
class OfficeHoursRepository @Inject constructor(
    private val api: OfficeHoursApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val slotsCache = TtlCache<Int, List<OfficeHoursSlot>>(ttlMillis = 30_000)
    private val bookingsCache = TtlCache<String, List<OfficeHoursBooking>>(ttlMillis = 30_000)

    suspend fun slots(subjectId: Int): Outcome<List<OfficeHoursSlot>> =
        slotsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("office-hours:slots:$subjectId", ListSerializer(OfficeHoursSlot.serializer())) {
                apiCall {
                    // Generated client methods return `Response<T>` (unlike `TapizApi`, which
                    // returns `T` directly and lets Retrofit throw `HttpException` itself) — a
                    // non-2xx must be raised explicitly so `apiCall` can still map it to a
                    // friendly `Outcome.Failure` instead of silently becoming an empty list.
                    val response = api.officeHoursBySubject(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "officeHoursBySubject: successful response with null body" }
                        .map(::toSlot)
                }
            }
        }

    suspend fun myBookings(): Outcome<List<OfficeHoursBooking>> =
        bookingsCache.getOrLoad("mine") {
            offlineCache.getOrFetch("office-hours:bookings", ListSerializer(OfficeHoursBooking.serializer())) {
                apiCall {
                    val response = api.officeHoursMyBookings()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "officeHoursMyBookings: successful response with null body" }
                        .map(::toBooking)
                }
            }
        }

    suspend fun book(slotId: Int, note: String): Outcome<Unit> =
        apiCall {
            val response = api.officeHoursBookSlot(slotId, OfficeHoursBookSlotRequest(note))
            if (!response.isSuccessful) throw HttpException(response)
        }.onSuccess { invalidate() }.toUnit()

    suspend fun cancel(slotId: Int): Outcome<Unit> =
        apiCall {
            val response = api.officeHoursCancelBooking(slotId)
            if (!response.isSuccessful) throw HttpException(response)
        }.onSuccess { invalidate() }.toUnit()

    private suspend fun invalidate() {
        slotsCache.clear()
        bookingsCache.clear()
        offlineCache.invalidate("office-hours:")
    }

    override suspend fun clearCache() {
        slotsCache.clear()
        bookingsCache.clear()
    }
}

private fun toSlot(row: OfficeHoursBySubject200ResponseInner): OfficeHoursSlot = OfficeHoursSlot(
    id = row.id,
    subjectId = row.subjectId,
    startsAt = row.startsAt,
    endsAt = row.endsAt,
    location = row.location,
    maxBookings = row.maxBookings,
    isActive = row.isActive,
    bookingCount = row.bookingCount,
)

private fun toBooking(row: OfficeHoursBookSlot201Response): OfficeHoursBooking = OfficeHoursBooking(
    id = row.id,
    slotId = row.slotId,
    status = row.status,
    note = row.note,
    bookedAt = row.bookedAt,
    cancelledAt = row.cancelledAt,
)
