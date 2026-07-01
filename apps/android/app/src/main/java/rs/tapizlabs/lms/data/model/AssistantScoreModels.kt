package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * A score sheet summary — `GET /score-sheets?subjectId` (assistant). Only the
 * fields the list shows are modelled; columns/rows arrive with the detail view.
 */
@Serializable
data class AssistantScoreSheet(
    val id: Int,
    val name: String = "",
    val academicYear: String = "",
    val isActive: Boolean = true,
    val isLocked: Boolean = false,
)

/**
 * Full assistant sheet — `GET /score-sheets/:id`. Reuses the shared [ScoreColumn]
 * (incl. `formula`); each [AssistantScoreRow] is one student with already-computed
 * cells (column id → display value), so the mobile card view never evaluates a
 * formula — it just reads values.
 */
@Serializable
data class AssistantSheetView(
    val id: Int,
    val name: String = "",
    val academicYear: String = "",
    val isLocked: Boolean = false,
    val subject: ScoreSubjectRef? = null,
    val columns: List<ScoreColumn> = emptyList(),
    val rows: List<AssistantScoreRow> = emptyList(),
)

@Serializable
data class AssistantScoreRow(
    val id: Int,
    val position: Int = 0,
    val studentId: Int? = null,
    val studentName: String? = null,
    val indexNumber: String? = null,
    val transferredFromYear: String? = null,
    /** Column id → already-computed cell value (read-only). */
    val computedCells: Map<Int, String> = emptyMap(),
) {
    val displayName: String get() = studentName?.takeIf { it.isNotBlank() } ?: "Red ${position + 1}"
}

@Serializable
data class SetScoreCellRequest(
    val rowId: Int,
    val columnId: Int,
    val value: String,
)
