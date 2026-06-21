package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.BookSlotRequest
import site.tapiz.student.data.model.OfficeHoursBooking
import site.tapiz.student.data.model.OfficeHoursSlot
import site.tapiz.student.data.remote.TapizApi
import site.tapiz.student.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Consultation slots per subject + the student's own bookings. Booking/cancel
 * invalidate both so the per-subject view reflects the change immediately.
 */
@Singleton
class OfficeHoursRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) {
    private val slotsCache = TtlCache<Int, List<OfficeHoursSlot>>(ttlMillis = 30_000)
    private val bookingsCache = TtlCache<String, List<OfficeHoursBooking>>(ttlMillis = 30_000)

    suspend fun slots(subjectId: Int): Outcome<List<OfficeHoursSlot>> =
        slotsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("office-hours:slots:$subjectId", ListSerializer(OfficeHoursSlot.serializer())) {
                apiCall { api.officeHoursSlots(subjectId) }
            }
        }

    suspend fun myBookings(): Outcome<List<OfficeHoursBooking>> =
        bookingsCache.getOrLoad("mine") {
            offlineCache.getOrFetch("office-hours:bookings", ListSerializer(OfficeHoursBooking.serializer())) {
                apiCall { api.myOfficeHoursBookings() }
            }
        }

    suspend fun book(slotId: Int, note: String): Outcome<Unit> =
        when (val r = apiCall { api.bookOfficeHoursSlot(slotId, BookSlotRequest(note)) }) {
            is Outcome.Success -> { invalidate(); Outcome.Success(Unit) }
            is Outcome.Failure -> r
        }

    suspend fun cancel(slotId: Int): Outcome<Unit> =
        when (val r = apiCall { api.cancelOfficeHoursBooking(slotId) }) {
            is Outcome.Success -> { invalidate(); Outcome.Success(Unit) }
            is Outcome.Failure -> r
        }

    private suspend fun invalidate() {
        slotsCache.clear()
        bookingsCache.clear()
        offlineCache.invalidate("office-hours:")
    }

    suspend fun clearCache() {
        slotsCache.clear()
        bookingsCache.clear()
    }
}
