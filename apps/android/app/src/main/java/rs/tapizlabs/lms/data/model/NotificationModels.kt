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
)
