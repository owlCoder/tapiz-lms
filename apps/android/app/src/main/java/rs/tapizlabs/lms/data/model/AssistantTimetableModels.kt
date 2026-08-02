package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * Assistant/faculty timetable entry returned by the current REST contract:
 * `GET /timetable/my-timetable` and `GET /timetable/my-timetable/current`.
 *
 * The generated SDK keeps the wire enums strict; the app model stores their
 * serialized values so UI/domain code remains tolerant of future enum values.
 */
@Serializable
data class AssistantTimetableEntry(
    val id: Int,
    val versionId: Int,
    val subjectId: Int,
    val roomId: Int? = null,
    val dayOfWeek: Int,
    val startTime: String,
    val endTime: String,
    val sessionType: String,
    val groupLabel: String = "",
    val parityWeek: String = "all",
    val note: String = "",
    val instructorIds: List<Int> = emptyList(),
    val isLocked: Boolean = false,
    val lockedByUserId: Int? = null,
    val lockedAt: String? = null,
    val occurrenceKey: String = "",
    val studentGroupId: Int? = null,
    val createdAt: String = "",
    val updatedAt: String = "",
    val subjectName: String = "",
    val roomName: String? = null,
    val instructorNames: List<String> = emptyList(),
)

@Serializable
data class AssistantTimetableChangeRequest(
    val id: Int,
    val entryId: Int,
    val requestedByUserId: Int? = null,
    val requestedByRole: String? = null,
    val changeType: String,
    val proposedInstructorId: Int? = null,
    val proposedRoomId: Int? = null,
    val proposedDayOfWeek: Int? = null,
    val proposedStartTime: String? = null,
    val proposedEndTime: String? = null,
    val reason: String = "",
    val status: String,
    val decidedByUserId: Int? = null,
    val decidedAt: String? = null,
    val decisionNote: String = "",
    val createdAt: String = "",
)

@Serializable
data class AssistantTimetableChangeInput(
    val entryId: Int,
    val changeType: String,
    val reason: String = "",
    val proposedRoomId: Int? = null,
    val proposedDayOfWeek: Int? = null,
    val proposedStartTime: String? = null,
    val proposedEndTime: String? = null,
)

object AssistantTimetableRules {
    fun academicYear(year: Int, month: Int): String =
        if (month >= 9) "$year-${year + 1}" else "${year - 1}-$year"

    fun dayLabel(dayOfWeek: Int, days: List<String>, other: String = "Ostalo"): String =
        days.getOrNull(dayOfWeek - 1) ?: other

    fun grouped(entries: List<AssistantTimetableEntry>): List<Pair<Int, List<AssistantTimetableEntry>>> =
        entries.groupBy { it.dayOfWeek }
            .toList()
            .sortedBy { if (it.first in 1..7) it.first else 8 }
            .map { (day, rows) -> day to rows.sortedWith(compareBy({ it.startTime }, { it.endTime }, { it.subjectName })) }

    fun isValidTimeRange(start: String, end: String): Boolean =
        runCatching { java.time.LocalTime.parse(start) < java.time.LocalTime.parse(end) }.getOrDefault(false)
}
