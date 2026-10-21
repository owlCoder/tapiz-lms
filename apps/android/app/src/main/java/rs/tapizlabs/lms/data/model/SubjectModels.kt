package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * A subject. The student endpoints (`GET /subjects/enrolled`, `/subjects/browsable`)
 * send the core fields; the assistant endpoints (`GET /subjects/my`, `/my/inactive`,
 * `PATCH /subjects/:id`) additionally send the management fields below. All extra
 * fields default so the same tolerant DTO serves both roles.
 */
@Serializable
data class Subject(
    val id: Int,
    val name: String = "",
    val code: String = "",
    val academicYear: String = "",
    val smer: String = "",
    val isActive: Boolean = true,
    val allowSelfEnrollment: Boolean = false,
    val sortOrder: Int = 0,
    val weeklyHours: Map<String, Int> = emptyMap(),
    val studyProgramId: Int? = null,
    val minAttendancePct: Int? = null,
    val qrRotateIntervalSec: Int? = null,
    val enrollCode: String? = null,
    // ── Assistant-only management fields (absent on student responses) ──────────
    val absenceThreshold: Int = 0,
    val sessionTypeLimits: Map<String, Int> = emptyMap(),
)

/** Body for `PATCH /subjects/:id` (assistant edit — all fields optional/partial). */
@Serializable
data class UpdateSubjectRequest(
    val name: String? = null,
    val code: String? = null,
    val academicYear: String? = null,
    val absenceThreshold: Int? = null,
    val sessionTypeLimits: Map<String, Int>? = null,
    val smer: String? = null,
    val allowSelfEnrollment: Boolean? = null,
)

/**
 * One session of a subject — `GET /sessions/student?subjectId=`.
 *
 * The API exposes `sessionType` (e.g. "Računarske vežbe") and `createdAt` (when
 * the session/QR was created, which is effectively the class day). There is no
 * separate "scheduled date" concept in the LMS, so `createdAt` is the day marker.
 */
@Serializable
data class Session(
    val id: Int,
    val sessionNumber: Int = 0,
    val sessionType: String? = null,
    val createdAt: String? = null,
    val isActive: Boolean = false,
)

/** Matches web's subject-wide absence policy; totals already count unique (type, number) terms. */
fun Subject.attendanceAtRisk(attended: Int, total: Int): Boolean {
    if (total <= 0) return false
    val missed = (total - attended).coerceAtLeast(0)
    val belowExamMinimum = minAttendancePct?.let { attended.toDouble() * 100 / total < it } ?: false
    return missed > absenceThreshold.coerceAtLeast(0) || belowExamMinimum
}
