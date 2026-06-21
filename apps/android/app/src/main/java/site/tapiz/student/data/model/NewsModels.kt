package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/**
 * An ecosystem-wide announcement from `GET /news/public` (platform news, info,
 * maintenance — authored by super admins, not per-subject). Tolerant: only `id`
 * is required so an API shape change never breaks deserialization.
 */
@Serializable
data class NewsPost(
    val id: Int,
    val title: String = "",
    val summary: String = "",
    val contentMarkdown: String = "",
    val type: String = "news",          // "maintenance" | "news" | "info"
    val published: Boolean = true,
    val publishedAt: String? = null,
    val createdAt: String? = null,
)
