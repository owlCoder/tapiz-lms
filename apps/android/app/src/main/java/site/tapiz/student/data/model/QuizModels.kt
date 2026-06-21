package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

/** A quiz a student can see for a subject (`GET /knowledge/quizzes/subject/:id`). */
@Serializable
data class QuizSummary(
    val id: Int,
    val title: String = "",
    val opensAt: String? = null,
    val closesAt: String? = null,
    val durationMinutes: Int? = null,
    val maxAttempts: Int = 0,
    val status: String = "open",           // open | closed | draft
    val questionCount: Int = 0,
    val showDetailedResults: Boolean = false,
)

/** Paged envelope for the quizzes list. */
@Serializable
data class QuizPage(
    val data: List<QuizSummary> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val limit: Int = 50,
    val totalPages: Int = 0,
)

@Serializable
data class QuestionOption(
    val id: Int,
    val text: String = "",
    val position: Int = 0,
)

/** One question in an attempt — no correctness info (student-facing). */
@Serializable
data class AttemptQuestion(
    val id: Int,
    val text: String = "",
    val type: String = "single",           // single | multiple | truefalse
    val points: Double = 0.0,              // API allows fractional points (e.g. 1.5)
    val options: List<QuestionOption> = emptyList(),
)

/** `POST /knowledge/quizzes/:quizId/start` → the live attempt. */
@Serializable
data class QuizAttemptStart(
    val attemptId: Int,
    val quizId: Int = 0,
    val title: String = "",
    val durationMinutes: Int? = null,
    val questions: List<AttemptQuestion> = emptyList(),
    val startedAt: String? = null,
    val expiresAt: String? = null,
    val draftAnswers: Map<String, List<Int>> = emptyMap(),
)

/** Body for `PATCH /knowledge/attempts/:attemptId/draft`. */
@Serializable
data class SaveDraftRequest(
    val answers: Map<String, List<Int>>,
)

@Serializable
data class SubmitAnswer(
    val questionId: Int,
    val selectedOptions: List<Int>,
)

/** Body for `POST /knowledge/attempts/:attemptId/submit`. */
@Serializable
data class QuizSubmitRequest(
    val answers: List<SubmitAnswer>,
)

/** `submit` and `result` responses, plus `my-attempts` items. */
@Serializable
data class AttemptResult(
    val attemptId: Int,
    val score: Double = 0.0,
    val maxScore: Double = 0.0,
    val percentage: Double = 0.0,
    val submittedAt: String? = null,
    val answers: List<AttemptAnswerResult> = emptyList(),
)

@Serializable
data class AttemptAnswerResult(
    val questionId: Int,
    val questionText: String = "",
    val selectedOptions: List<Int> = emptyList(),
    val isCorrect: Boolean = false,
    val points: Double = 0.0,              // API allows fractional points (e.g. 1.5)
    val earnedPoints: Double = 0.0,
    val explanation: String? = null,
)
