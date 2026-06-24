package rs.tapizlms.app.data.model

import kotlinx.serialization.Serializable

/**
 * One attendance record as returned to the assistant — `GET /attendance/by-session/:id`
 * and `/attendance/all`. The student identity is nested under [student]; only the
 * fields the roster shows are modelled (the rest of the record is ignored).
 */
@Serializable
data class AssistantAttendanceRecord(
    val id: Int,
    val recordedAt: String? = null,
    val student: StudentRef,
)

/** Paged attendance — `GET /attendance/all?subjectId&page&limit`. */
@Serializable
data class AttendanceRecordPage(
    val data: List<AssistantAttendanceRecord> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val limit: Int = 0,
    val totalPages: Int = 0,
)

@Serializable
data class ManualAttendanceRequest(
    val subjectId: Int,
    val studentId: Int,
    val sessionId: Int,
)

@Serializable
data class ManualBulkAttendanceRequest(
    val subjectId: Int,
    val sessionId: Int,
    val studentIds: List<Int>,
)

/** Response of `POST /attendance/manual-bulk`. */
@Serializable
data class BulkAttendanceResponse(
    val added: List<Int> = emptyList(),
    val duplicates: List<Int> = emptyList(),
    val message: String = "",
)

// ── Analytics (gated 'analytics') ───────────────────────────────────────────

/** `GET /attendance/stats?subjectId` — summary + per-session/per-student counts. */
@Serializable
data class AttendanceStats(
    val totalStudents: Int = 0,
    val totalSessions: Int = 0,
    val totalAttendances: Int = 0,
    val perSession: List<SessionAttendanceCount> = emptyList(),
    val perStudent: List<StudentAttendanceCount> = emptyList(),
)

@Serializable
data class SessionAttendanceCount(
    val sessionId: String = "",
    val sessionNumber: String = "",
    val sessionType: String = "",
    val count: String = "0",
)

@Serializable
data class StudentAttendanceCount(
    val firstName: String = "",
    val lastName: String = "",
    val indexNumber: String = "",
    val smer: String = "",
    val enrollmentYear: String = "",
    val count: String = "0",
)
