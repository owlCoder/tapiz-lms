package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.AttemptResult
import site.tapiz.student.data.model.QuizAttemptStart
import site.tapiz.student.data.model.QuizSubmitRequest
import site.tapiz.student.data.model.QuizSummary
import site.tapiz.student.data.model.SaveDraftRequest
import site.tapiz.student.data.model.SubmitAnswer
import site.tapiz.student.data.remote.TapizApi
import site.tapiz.student.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Quizzes for a subject and the attempt lifecycle (start → draft → submit →
 * result). Only the list is cached; attempt operations are one-shot and always
 * hit the API. Submitting clears the list cache so attempt counts refresh.
 */
@Singleton
class QuizRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) {
    private val listCache = TtlCache<Int, List<QuizSummary>>(ttlMillis = 30_000)

    suspend fun quizzes(subjectId: Int): Outcome<List<QuizSummary>> =
        listCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("quizzes:list:$subjectId", ListSerializer(QuizSummary.serializer())) {
                apiCall { api.quizzes(subjectId).data }
            }
        }

    suspend fun startAttempt(quizId: Int): Outcome<QuizAttemptStart> =
        apiCall { api.startQuizAttempt(quizId) }

    suspend fun myAttempts(quizId: Int): Outcome<List<AttemptResult>> =
        apiCall { api.myQuizAttempts(quizId) }

    /** Best-effort draft autosave; answers keyed by question id. */
    suspend fun saveDraft(attemptId: Int, answers: Map<Int, List<Int>>): Outcome<Unit> =
        when (val r = apiCall { api.saveQuizDraft(attemptId, SaveDraftRequest(answers.mapKeys { it.key.toString() })) }) {
            is Outcome.Success -> Outcome.Success(Unit)
            is Outcome.Failure -> r
        }

    suspend fun submit(attemptId: Int, answers: Map<Int, List<Int>>): Outcome<AttemptResult> {
        val body = QuizSubmitRequest(answers.map { SubmitAnswer(it.key, it.value) })
        val result = apiCall { api.submitQuizAttempt(attemptId, body) }
        if (result is Outcome.Success) {
            listCache.clear()
            offlineCache.invalidate("quizzes:list:")
        }
        return result
    }

    suspend fun result(attemptId: Int): Outcome<AttemptResult> =
        apiCall { api.quizAttemptResult(attemptId) }

    suspend fun clearCache() = listCache.clear()
}
