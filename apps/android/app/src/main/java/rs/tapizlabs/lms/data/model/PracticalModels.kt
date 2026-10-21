package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

@Serializable
data class PracticalActivity(
    val id: Int, val title: String, val activityType: String = "", val subject_id: Int = 0,
    val description: String = "", val uploadsOpenAt: String? = null, val uploadsCloseAt: String? = null,
    val maxFileSizeMb: Int = 10, val allowedMimeTypes: List<String> = emptyList(),
    val attachments: List<PracticalFile> = emptyList(),
)
@Serializable
data class PracticalFile(val id: Int, val fileName: String, val mimeType: String = "", val size: Long = 0)
@Serializable
data class PracticalSubmission(
    val id: Int, val score: Double? = null, val comment: String? = null,
    val submittedAt: String = "", val files: List<PracticalFile> = emptyList(),
    val studentId: Int = 0, val studentName: String = "", val indexNumber: String = "",
)

/** Respect both the assignment's rule and the deployed API's request-size ceiling. */
val PracticalActivity.uploadLimitMb: Int get() = maxFileSizeMb.coerceIn(1, rs.tapizlabs.lms.core.MAX_API_UPLOAD_MB)
