package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable
import java.time.Instant
import java.time.ZoneId

@Serializable
data class WeekItem(
    val id: String, val kind: String, val title: String, val subjectId: Int?, val subjectName: String?,
    val startsAt: String, val endsAt: String?, val status: String, val location: String?,
    val targetType: String, val entityId: Int?, val targetSubjectId: Int?,
)

/** Agenda dates and times refer to the device's local zone, including midnight/DST boundaries. */
fun WeekItem.localStart(zone: ZoneId = ZoneId.systemDefault()) =
    runCatching { Instant.parse(startsAt).atZone(zone) }.getOrNull()

sealed interface WeekDestination {
    data class Subject(val id: Int, val name: String, val tab: String) : WeekDestination
    data class Web(val url: String) : WeekDestination
}

/** Only typed positive API identifiers produce destinations; no remote URL is trusted. */
fun WeekItem.destination(): WeekDestination? {
    val entity = entityId?.takeIf { it > 0 } ?: return null
    val subject = targetSubjectId?.takeIf { it > 0 } ?: return null
    val tab = when (targetType) {
        "lecture" -> "Termini"
        "quiz" -> "Kvizovi"
        "form" -> "Forme"
        "office_hours" -> "Konsultacije"
        "practical", "exam" -> {
            val webTab = if (targetType == "exam") "exams" else "practical"
            val key = if (targetType == "exam") "examId" else "activityId"
            return WeekDestination.Web("https://tapizlms.vercel.app/dashboard?subjectId=$subject&tab=$webTab&$key=$entity")
        }
        else -> return null
    }
    return WeekDestination.Subject(subject, subjectName.orEmpty(), tab)
}
