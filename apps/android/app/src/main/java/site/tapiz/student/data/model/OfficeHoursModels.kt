package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/** A bookable consultation slot — `GET /office-hours/subject/:subjectId`. */
@Serializable
data class OfficeHoursSlot(
    val id: Int,
    val subjectId: Int? = null,
    val startsAt: String? = null,
    val endsAt: String? = null,
    val location: String = "",
    val maxBookings: Int = 0,
    val isActive: Boolean = true,
    val notes: String = "",
    val bookingCount: Int = 0,
) {
    val isFull: Boolean get() = maxBookings in 1..bookingCount
}

/** A student's booking — `GET /office-hours/my-bookings` and book response. */
@Serializable
data class OfficeHoursBooking(
    val id: Int,
    val slotId: Int,
    val status: String = "confirmed",
    val note: String = "",
    val bookedAt: String? = null,
    val cancelledAt: String? = null,
)

/** Body for `POST /office-hours/slots/:slotId/book`. */
@Serializable
data class BookSlotRequest(
    val note: String = "",
)
