package rs.tapizlabs.lms.data.model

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
    val folder: String = "",
    val isPublished: Boolean = true,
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
    val size: Long? = null,
)

data class MaterialPage(val materials: List<Material>, val page: Int, val totalPages: Int)

/** Shared direct projections for paginated/grouped reads and full material details. */
internal fun rs.tapizlms.sdk.generated.models.MaterialGetBySubjectGrouped200ResponseInner.toMaterial() = Material(
    id = id, title = title, folder = folder, category = folder, description = description,
    isPublished = isPublished, isVisible = isPublished, createdAt = createdAt,
    attachments = attachments.map { it.toMaterialAttachment() },
)
internal fun rs.tapizlms.sdk.generated.models.MaterialGetById200Response.toMaterial() = Material(
    id = id, title = title, folder = folder, category = folder, description = description,
    isPublished = isPublished, isVisible = isPublished, createdAt = createdAt,
    attachments = attachments.map { it.toMaterialAttachment() },
)
private fun rs.tapizlms.sdk.generated.models.MaterialGetBySubjectGrouped200ResponseInnerAttachmentsInner.toMaterialAttachment() = MaterialAttachment(
    id = id, fileName = fileName, mimeType = mimeType, sizeBytes = propertySize.toLong(),
)
