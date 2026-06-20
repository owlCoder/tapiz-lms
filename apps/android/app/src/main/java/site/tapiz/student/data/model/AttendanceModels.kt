package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/** `GET /attendance/my?subjectId=` → list of recorded attendances + total sessions. */
@Serializable
data class MyAttendanceResponse(
    val attendances: List<AttendanceRecord> = emptyList(),
    val totalSessions: Int = 0,
) {
    val attendedCount: Int get() = attendances.size
    /** Sessions the student missed (never below zero). */
    val missedCount: Int get() = (totalSessions - attendedCount).coerceAtLeast(0)
}

@Serializable
data class AttendanceRecord(
    val id: Int,
    val recordedAt: String? = null,
    val session: SessionRef? = null,
)

@Serializable
data class SessionRef(
    val id: Int,
    val sessionNumber: Int = 0,
    val type: String? = null,
)

/** Body for `POST /attendance/scan` — the QR encodes sessionId + a one-time token. */
@Serializable
data class ScanRequest(
    val sessionId: Int,
    val token: String,
)
