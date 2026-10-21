package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/** `GET /attendance/my?subjectId=` → list of recorded attendances + total sessions. */
@Serializable
data class MyAttendanceResponse(
    val attendances: List<AttendanceRecord> = emptyList(),
    val totalSessions: Int = 0,
) {
    /** A term is (type, number), regardless of assistant or realization date. */
    val attendedCount: Int get() = attendances.mapNotNull { it.session }
        .distinctBy { it.sessionType to it.sessionNumber }.size
    /** Terms the student missed (never below zero). */
    val missedCount: Int get() = (totalSessions - attendedCount).coerceAtLeast(0)
}

@Serializable
data class AttendanceRecord(
    /** ISO timestamp when the student was checked in — the authoritative date/time. */
    val recordedAt: String? = null,
    val session: SessionRef? = null,
)

@Serializable
data class SessionRef(
    val id: Int,
    val sessionNumber: Int = 0,
    /** API field is `sessionType` (e.g. "Računarske vežbe"); kept as the public name. */
    val sessionType: String? = null,
)

/** Body for `POST /attendance/scan` — the QR encodes sessionId + a one-time token. */
@Serializable
data class ScanRequest(
    val sessionId: Int,
    val token: String,
)

/**
 * `GET /attendance/my-qr-token` — the short-lived signed identity token behind the
 * student's personal "Moj QR" code. Transient (never cached): [expiresIn] seconds.
 */
data class StudentQrToken(
    val token: String,
    val expiresIn: Int,
)
