package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/** A subject as returned by `GET /subjects/enrolled` and `/subjects/browsable`. */
@Serializable
data class Subject(
    val id: Int,
    val name: String = "",
    val code: String = "",
    val academicYear: String = "",
    val smer: String = "",
    val absenceThreshold: Int = 0,
    val isActive: Boolean = true,
    val allowSelfEnrollment: Boolean = false,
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
)
