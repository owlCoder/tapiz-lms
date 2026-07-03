package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * A bookable consultation slot — `GET /office-hours/subject/:subjectId` (student) and
 * `GET /office-hours/slots` (assistant). [assistantId]/[notes]/[createdAt] are only present on
 * the assistant-side response but are harmless defaults on the student-side one.
 */
@Serializable
data class OfficeHoursSlot(
    val id: Int,
    val assistantId: Int = 0,
    val subjectId: Int? = null,
    val startsAt: String? = null,
    val endsAt: String? = null,
    val location: String = "",
    val maxBookings: Int = 0,
    val isActive: Boolean = true,
    val notes: String = "",
    val createdAt: String? = null,
    val bookingCount: Int = 0,
) {
    val isFull: Boolean get() = maxBookings in 1..bookingCount
}

/**
 * A booking — `GET /office-hours/my-bookings` and book response (student), or
 * `GET /office-hours/slots/:slotId/bookings` (assistant, adds the student-identifying fields).
 */
@Serializable
data class OfficeHoursBooking(
    val id: Int,
    val slotId: Int,
    val studentId: Int = 0,
    val status: String = "confirmed",
    val note: String = "",
    val bookedAt: String? = null,
    val cancelledAt: String? = null,
    val smer: String? = null,
    val indexNumber: Int? = null,
    val enrollmentYear: Int? = null,
)

/** Body for `POST /office-hours/slots/:slotId/book`. */
@Serializable
data class BookSlotRequest(
    val note: String = "",
)

/**
 * Body for assistant create/update slot — `POST /office-hours/slots`, `PATCH /office-hours/slots/:slotId`.
 * [subjectId] is required — a slot with no subject is unreachable by students (both web and
 * Android only ever list office hours scoped to a subject), so the form no longer allows it.
 */
data class SlotFormInput(
    val subjectId: Int,
    val startsAt: String,
    val endsAt: String,
    val location: String = "",
    val maxBookings: Int = 1,
    val notes: String = "",
)
