package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

@Serializable
data class AssistantTeam(
    val id: Int, val subjectId: Int, val name: String,
    val scoreColumnId: Int? = null, val members: List<AssistantTeamMember> = emptyList(),
)
@Serializable
data class AssistantTeamMember(
    val studentId: Int, val firstName: String = "", val lastName: String = "",
    val indexNumber: Int = 0, val enrollmentYear: Int = 0, val smer: String = "",
) {
    val fullName get() = "$firstName $lastName".trim()
    val indexLabel get() = formatStudentIndex(smer, indexNumber, enrollmentYear)
}
@Serializable
data class TeamMembersResult(
    val team: AssistantTeam, val added: List<Int> = emptyList(), val duplicates: List<Int> = emptyList(),
)
