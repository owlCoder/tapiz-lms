package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

/**
 * A subject-linked form as an enrolled student sees it — `GET /forms/subject/{id}/open`.
 * [hasResponded] drives the "Popunjeno" badge and whether tapping opens the fill
 * form or the read-only answer.
 */
@Serializable
data class StudentFormSummary(
    val id: Int,
    val title: String = "",
    val description: String? = null,
    val subjectId: Int = 0,
    val openAt: String? = null,
    val closeAt: String? = null,
    val createdAt: String? = null,
    val hasResponded: Boolean = false,
    val responseId: Int? = null,
)

/** Form to fill — `GET /forms/{id}/student-view` (questions included). */
@Serializable
data class StudentFormView(
    val id: Int,
    val title: String = "",
    val description: String? = null,
    val openAt: String? = null,
    val closeAt: String? = null,
    val subjectId: Int? = null,
    val questions: List<StudentFormQuestion> = emptyList(),
)

/**
 * One question. [options] is dynamic on the wire (record or array), so it stays a
 * raw [JsonElement] that the UI flattens into selectable choice labels.
 */
@Serializable
data class StudentFormQuestion(
    val id: Int,
    val label: String = "",
    val type: String = "",
    val required: Boolean = false,
    val options: JsonElement? = null,
    val position: Int = 0,
)

/** The student's own response — `GET /forms/{id}/my-response`. Answers are dynamic. */
@Serializable
data class StudentFormResponse(
    val id: Int,
    val formId: Int,
    val answers: Map<String, JsonElement> = emptyMap(),
    val submittedAt: String? = null,
)

/** Body for `POST /forms/{id}/submit-auth`. */
@Serializable
data class StudentFormSubmitRequest(
    val answers: Map<String, JsonElement>,
)
