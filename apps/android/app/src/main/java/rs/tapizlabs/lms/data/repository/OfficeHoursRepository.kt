package rs.tapizlabs.lms.data.repository

import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.OfficeHoursBooking
import rs.tapizlabs.lms.data.model.OfficeHoursSlot
import rs.tapizlabs.lms.data.model.SlotFormInput
import rs.tapizlabs.lms.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlms.sdk.generated.apis.OfficeHoursApi
import rs.tapizlms.sdk.generated.models.OfficeHoursBookSlotRequest
import rs.tapizlms.sdk.generated.models.OfficeHoursBySubject200ResponseInner
import rs.tapizlms.sdk.generated.models.OfficeHoursCreateSlotRequest
import rs.tapizlms.sdk.generated.models.OfficeHoursListSlots200ResponseInner
import rs.tapizlms.sdk.generated.models.OfficeHoursSlotBookings200ResponseInner
import java.time.OffsetDateTime
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Uses the generated `OfficeHoursApi` (RouteContract Phase 7 — student routes plus the 5
 * assistant slot-management routes, both Android-targeted — see `apps/api/MIGRATIONPLAN.md`)
 * instead of the hand-written `TapizApi` methods. The generated wire DTOs are strict (all
 * non-optional fields required); they're mapped onto the app's existing tolerant
 * [OfficeHoursSlot]/[OfficeHoursBooking] models so UI/domain code and the offline cache shape are
 * unchanged.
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
                        .map(::toAssistantBooking)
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

    // ── Assistant slot management ─────────────────────────────────────────────

    suspend fun mySlots(upcoming: Boolean = true): Outcome<List<OfficeHoursSlot>> = apiCall {
        val target = if (upcoming) {
            OfficeHoursApi.UpcomingOfficeHoursListSlots.`true`
        } else {
            OfficeHoursApi.UpcomingOfficeHoursListSlots.`false`
        }
        val response = api.officeHoursListSlots(target)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()) { "officeHoursListSlots: successful response with null body" }.map(::toSlot)
    }

    suspend fun createSlot(input: SlotFormInput): Outcome<OfficeHoursSlot> =
        apiCall {
            val response = api.officeHoursCreateSlot(input.toRequest())
            if (!response.isSuccessful) throw HttpException(response)
            toSlot(requireNotNull(response.body()) { "officeHoursCreateSlot: successful response with null body" })
        }.onSuccess { invalidate() }

    suspend fun updateSlot(slotId: Int, input: SlotFormInput): Outcome<OfficeHoursSlot> =
        apiCall {
            val response = api.officeHoursUpdateSlot(slotId, input.toRequest())
            if (!response.isSuccessful) throw HttpException(response)
            toSlot(requireNotNull(response.body()) { "officeHoursUpdateSlot: successful response with null body" })
        }.onSuccess { invalidate() }

    suspend fun deleteSlot(slotId: Int): Outcome<Unit> =
        apiCall {
            val response = api.officeHoursDeleteSlot(slotId)
            if (!response.isSuccessful) throw HttpException(response)
        }.onSuccess { invalidate() }.toUnit()

    suspend fun slotBookings(slotId: Int): Outcome<List<OfficeHoursBooking>> = apiCall {
        val response = api.officeHoursSlotBookings(slotId)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()) { "officeHoursSlotBookings: successful response with null body" }
            .map(::toAssistantBooking)
    }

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

private fun toSlot(row: OfficeHoursListSlots200ResponseInner): OfficeHoursSlot = OfficeHoursSlot(
    id = row.id,
    assistantId = row.assistantId,
    subjectId = row.subjectId,
    startsAt = row.startsAt,
    endsAt = row.endsAt,
    location = row.location,
    maxBookings = row.maxBookings,
    isActive = row.isActive,
    notes = row.notes,
    createdAt = row.createdAt,
    bookingCount = row.bookingCount,
)

private fun toAssistantBooking(row: OfficeHoursSlotBookings200ResponseInner): OfficeHoursBooking = OfficeHoursBooking(
    id = row.id,
    slotId = row.slotId,
    studentId = row.studentId,
    status = row.status,
    note = row.note,
    bookedAt = row.bookedAt,
    cancelledAt = row.cancelledAt,
    smer = row.smer,
    indexNumber = row.indexNumber,
    enrollmentYear = row.enrollmentYear,
)

private fun SlotFormInput.toRequest(): OfficeHoursCreateSlotRequest = OfficeHoursCreateSlotRequest(
    startsAt = OffsetDateTime.parse(startsAt),
    endsAt = OffsetDateTime.parse(endsAt),
    location = location,
    maxBookings = maxBookings,
    notes = notes,
    subjectId = subjectId,
)
