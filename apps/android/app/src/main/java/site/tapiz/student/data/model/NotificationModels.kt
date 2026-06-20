package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/**
 * One notification for the logged-in student. Mirrors the backend `Notification`
 * DTO (`GET /notifications`). Tolerant: only `id` is required, the rest default so
 * a shape change on the API never crashes deserialization.
 */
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

/** Paged envelope used by `GET /notifications?page&limit`. */
@Serializable
data class NotificationPage(
    val data: List<Notification> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val limit: Int = 50,
    val totalPages: Int = 0,
)

/** `GET /notifications/unread-count` → `{ count }`. */
@Serializable
data class UnreadCountResponse(
    val count: Int = 0,
)
