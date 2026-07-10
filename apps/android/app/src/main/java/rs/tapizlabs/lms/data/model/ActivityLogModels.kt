package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * One activity-log row — `GET /activity-log/my`. [entity]/[action] are kept as plain
 * strings (not enums) so an unrecognized future value doesn't break deserialization;
 * map to a display label with an else-fallback in the UI layer.
 */
@Serializable
data class ActivityLogEntry(
    val id: Int,
    val assistantId: Int? = null,
    val facultyId: Int? = null,
    val subjectId: Int? = null,
    val entity: String,
    val action: String,
    val entityId: Int? = null,
    val entityTitle: String,
    val createdAt: String,
)

@Serializable
data class ActivityLogPage(
    val data: List<ActivityLogEntry> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val limit: Int = 5,
    val totalPages: Int = 1,
)
