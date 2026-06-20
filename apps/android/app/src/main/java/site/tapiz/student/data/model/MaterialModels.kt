package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/**
 * `GET /materials/subject/:subjectId/grouped` returns materials bucketed by
 * category. The exact grouping keys are decided by the API, so we model it as a
 * flat list and group on the client where needed. Fields kept optional/tolerant.
 */
@Serializable
data class Material(
    val id: Int,
    val title: String = "",
    val description: String? = null,
    val category: String? = null,
    val isVisible: Boolean = true,
    val createdAt: String? = null,
    val attachments: List<MaterialAttachment> = emptyList(),
)

@Serializable
data class MaterialAttachment(
    val id: Int,
    val fileName: String = "",
    val mimeType: String? = null,
    val sizeBytes: Long? = null,
)
