package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * Score sheets the student can see, grouped by subject —
 * `GET /score-sheets/student/subjects`. Mirrors the web `StudentSubjectWithSheets`.
 */
@Serializable
data class StudentScoreSubject(
    val subject: ScoreSubjectRef,
    val sheets: List<ScoreSheetRef> = emptyList(),
)

@Serializable
data class ScoreSubjectRef(
    val id: Int,
    val name: String = "",
    val code: String = "",
)

@Serializable
data class ScoreSheetRef(
    val id: Int,
    val name: String = "",
    val academicYear: String = "",
)

/**
 * A single sheet rendered for the student — `GET /score-sheets/student/sheet/:id`.
 * `row.computedCells` maps a column id → its already-computed display value, so the
 * client just reads values and never evaluates formulas.
 */
@Serializable
data class StudentSheetView(
    val sheetId: Int,
    val sheetName: String = "",
    val academicYear: String = "",
    val subjectName: String = "",
    val subjectCode: String = "",
    val columns: List<ScoreColumn> = emptyList(),
    val row: ScoreRow? = null,
)

@Serializable
data class ScoreColumn(
    val id: Int,
    val name: String = "",
    val type: String = "",
    val maxPoints: Double? = null,
    val passThreshold: Double? = null,
    val position: Int = 0,
    /** Present only on the assistant sheet view; null for student/text columns. */
    val formula: String? = null,
)

@Serializable
data class ScoreRow(
    /** Column id → computed cell value (already evaluated server-side). */
    val computedCells: Map<Int, String> = emptyMap(),
)
