package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * Assistant account profile — `GET /auth/assistant-profile`. Mirrors the web
 * settings dialog: editable name + email (no grupa; that's student-only).
 */
@Serializable
data class AssistantProfile(
    val email: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val universityName: String? = null,
    val facultyName: String? = null,
) {
    val displayName: String
        get() = listOfNotNull(firstName?.ifBlank { null }, lastName?.ifBlank { null })
            .joinToString(" ")
            .ifBlank { "Asistent" }
}

/** Body for `PATCH /auth/assistant-profile`. */
@Serializable
data class UpdateAssistantProfileRequest(
    val firstName: String,
    val lastName: String,
    val email: String,
)
