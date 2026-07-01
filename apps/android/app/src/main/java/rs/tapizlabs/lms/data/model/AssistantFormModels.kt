package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

/** A form summary row — `GET /forms` (gated 'forms'). */
@Serializable
data class FormSummary(
    val id: Int,
    val title: String = "",
    val description: String? = null,
    val isActive: Boolean = false,
    val isResultsPublic: Boolean = false,
    val openAt: String? = null,
    val closeAt: String? = null,
    val createdAt: String? = null,
    val responses: Int = 0,
    val subjectId: Int? = null,
    val permission: String = "view",
)

/** Full form with questions — `GET /forms/:id`. */
@Serializable
data class FormDetail(
    val id: Int,
    val title: String = "",
    val description: String? = null,
    val isActive: Boolean = false,
    val isResultsPublic: Boolean = false,
    val openAt: String? = null,
    val closeAt: String? = null,
    val createdAt: String? = null,
    val subjectId: Int? = null,
    val permission: String = "view",
    val questions: List<FormQuestion> = emptyList(),
)

@Serializable
data class FormQuestion(
    val id: Int,
    val label: String = "",
    val type: String = "",
    val required: Boolean = false,
    /** Choice labels for select/radio/checkbox; empty for free-text question types. */
    val options: List<String> = emptyList(),
    val position: Int = 0,
)

/**
 * `GET /forms/:id/response-stats` — per-question aggregates. Choice questions carry
 * [options] (counts/percentages); open-text questions carry raw [answers].
 */
@Serializable
data class FormResponseStats(
    val questions: List<FormQuestionStat> = emptyList(),
)

@Serializable
data class FormQuestionStat(
    val id: Int,
    val text: String = "",
    val type: String = "",
    val totalResponses: Int = 0,
    val options: List<FormQuestionStatOption>? = null,
    val answers: List<String>? = null,
)

@Serializable
data class FormQuestionStatOption(
    val text: String = "",
    val count: Int = 0,
    val percentage: Double = 0.0,
)

/**
 * `GET /forms/:id/responses` — the questions plus each submitted response. Answers
 * are dynamic (string or list), so they stay as raw [JsonElement] the UI renders
 * defensively. Nullable because the endpoint may return null when there are none.
 */
@Serializable
data class FormResponses(
    val questions: List<FormQuestion> = emptyList(),
    val responses: List<FormResponse> = emptyList(),
)

@Serializable
data class FormResponse(
    val id: Int,
    val answers: Map<String, JsonElement> = emptyMap(),
    val submittedAt: String? = null,
)
