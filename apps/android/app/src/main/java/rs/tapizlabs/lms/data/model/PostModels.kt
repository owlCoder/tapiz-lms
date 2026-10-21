package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * Subject posts (`GET /posts/subject/:subjectId`). For a student the backend
 * returns only published, currently-visible posts. The list endpoint returns
 * [PostSummary] items (with a `contentPreview`); the detail endpoint returns the
 * full `content`. Both carry the same attachment list, so the UI can render
 * attachments straight from the summary without a detail round-trip.
 *
 * All fields are tolerant: dates are ISO strings (nullable), numeric ids are
 * required, and unknown keys are ignored so backend additions don't break parsing.
 */
@Serializable
data class PostSummary(
    val id: Int,
    val title: String = "",
    /** Short plain-text preview the list endpoint provides instead of full content. */
    val contentPreview: String = "",
    val isPublished: Boolean = true,
    val subject_id: Int = 0,
    val assistant_id: Int = 0,
    val attachmentCount: Int = 0,
    val attachments: List<PostAttachment> = emptyList(),
    val publishAt: String? = null,
    val expiresAt: String? = null,
    val lockAfter: String? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null,
)

@Serializable
data class PostAttachment(
    val id: Int,
    val post_id: Int = 0,
    val fileId: String = "",
    val fileName: String = "",
    val mimeType: String? = null,
    /** Byte size; backend key is `size`. */
    val size: Long? = null,
    val uploadedAt: String? = null,
)

@Serializable
data class PostDetail(
    val id: Int, val title: String, val content: String, val subject_id: Int,
    val isPublished: Boolean = true, val pinnedAt: String? = null,
    val poll: PostPoll? = null, val attachments: List<PostAttachment> = emptyList(),
)
@Serializable
data class PostPoll(val closesAt: String? = null, val options: List<PostPollOption> = emptyList(), val myVote: Int? = null)
@Serializable
data class PostPollOption(val id: Int, val label: String, val voteCount: Int = 0)
data class PostPage(val posts: List<PostSummary>, val page: Int, val totalPages: Int)
