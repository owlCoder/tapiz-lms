package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.BookSlotRequest
import rs.tapizlms.app.data.model.OfficeHoursBooking
import rs.tapizlms.app.data.model.OfficeHoursSlot
import rs.tapizlms.app.data.remote.TapizApi
import rs.tapizlms.app.data.local.OfflineCache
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
) : ClearableCache {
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
        apiCall { api.bookOfficeHoursSlot(slotId, BookSlotRequest(note)) }.onSuccess { invalidate() }.toUnit()

    suspend fun cancel(slotId: Int): Outcome<Unit> =
        apiCall { api.cancelOfficeHoursBooking(slotId) }.onSuccess { invalidate() }.toUnit()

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
