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

/** One session of a subject — `GET /sessions/student?subjectId=`. */
@Serializable
data class Session(
    val id: Int,
    val sessionNumber: Int = 0,
    val type: String? = null,
    val title: String? = null,
    val date: String? = null,
)
