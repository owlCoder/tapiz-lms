package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * One notification for the logged-in student. Mirrors the backend `Notification`
 * DTO (`GET /notifications`). Tolerant: only `id` is required, the rest default so
 * a shape change on the API never crashes deserialization.
 */
data class NotificationPage(
    val items: List<Notification>,
    val page: Int,
    val hasMore: Boolean,
)

@Serializable
data class Notification(
    val id: Int,
    val type: String = "INFO",
    val message: String = "",
    val isRead: Boolean = false,
    val subject: Subject? = null,
    val assistantId: Int? = null,
    val targetStudentId: Int? = null,
    val createdAt: String? = null,
    val target: NotificationTarget? = null,
)

data class NotificationPreference(val category: String, val channel: String, val enabled: Boolean)

@Serializable
data class NotificationTarget(val type: String, val id: Int)

/** Positive typed IDs only. The API never supplies a URL to launch. */
fun Notification.destination(): NotificationDestination? {
    val target = target?.takeIf { it.id > 0 } ?: return null
    val subject = subject?.takeIf { it.id > 0 } ?: return null
    return when (target.type) {
        "grade" -> NotificationDestination.Scores
        "exam" -> NotificationDestination.SubjectLearning(subject.id, "exams")
        "office_hour" -> NotificationDestination.SubjectTab(subject.id, subject.name, "Konsultacije")
        "assignment" -> NotificationDestination.SubjectLearning(subject.id, "practical")
        else -> null
    }
}
sealed interface NotificationDestination {
    data object Scores : NotificationDestination
    data class SubjectLearning(val subjectId: Int, val mode: String) : NotificationDestination
    data class SubjectTab(val subjectId: Int, val name: String, val tab: String) : NotificationDestination
}
