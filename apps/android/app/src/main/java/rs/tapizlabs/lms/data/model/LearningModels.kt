package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable
import okhttp3.HttpUrl.Companion.toHttpUrl

@Serializable
data class ExamTerm(
    val id: Int, val subjectId: Int, val name: String, val subjectName: String,
    val examAt: String, val location: String = "", val registrationDeadline: String? = null,
    val maxSeats: Int? = null, val registeredCount: Int = 0, val notes: String = "",
    val isRegistered: Boolean = false, val assignedSlotAt: String? = null,
)

@Serializable
data class StudySet(
    val id: Int, val name: String, val subjectId: Int, val cardCount: Int = 0,
    val subjectName: String = "",
)

@Serializable
data class StudyCard(val id: Int, val question: String, val answer: String)

@Serializable
data class SyllabusWeek(
    val id: Int, val weekNumber: Int, val title: String, val description: String = "",
    val materialIds: List<Int> = emptyList(),
)

@Serializable
data class StudyTeam(val id: Int, val name: String, val members: List<TeamMember> = emptyList())

@Serializable
data class TeamMember(val studentId: Int, val firstName: String, val lastName: String)

@Serializable
data class AttendanceSummary(
    val subjectId: Int, val subjectName: String, val subjectCode: String,
    val attendedCurrentYear: Int, val totalSessionsCurrentYear: Int,
    val attendedAllTime: Int, val totalSessionsAllTime: Int,
)

@Serializable
data class AcademicEvent(val id: Int, val name: String, val startsAt: String, val endsAt: String, val kind: String = "", val blackout: Boolean = false)

/** A revocable public read link; tokens stay in memory and are never logged. */
@Serializable
data class StudyShareLink(val token: String, val expiresAt: String? = null) {
    fun publicUrl(webBaseUrl: String): String = webBaseUrl.toHttpUrl().newBuilder()
        .addPathSegments("public/flashcard-sets").addPathSegment(token).build().toString()
}

internal fun rs.tapizlms.sdk.generated.models.SyllabusList200ResponseInner.toSyllabusWeek() = SyllabusWeek(
    id, weekNumber, title, description, materialIds,
)
