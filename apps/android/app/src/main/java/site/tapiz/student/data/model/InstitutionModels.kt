package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/** Public institution lookups used by registration (no auth). */
@Serializable
data class University(
    val id: Int,
    val name: String = "",
    val shortName: String = "",
)

@Serializable
data class Faculty(
    val id: Int,
    val universityId: Int = 0,
    val name: String = "",
    val shortName: String = "",
)

@Serializable
data class StudyProgram(
    val id: Int,
    val facultyId: Int = 0,
    val name: String = "",
    val shortName: String = "",
    val fullName: String? = null,
    val englishName: String? = null,
)
