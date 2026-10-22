package rs.tapizlabs.lms.data.repository

import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.AttemptResult
import rs.tapizlabs.lms.data.model.QuizAttemptStart
import rs.tapizlabs.lms.data.model.QuizSubmitRequest
import rs.tapizlabs.lms.data.model.QuizSummary
import rs.tapizlabs.lms.data.model.SaveDraftRequest
import rs.tapizlabs.lms.data.model.SubmitAnswer
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.local.QuizDraftStore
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
    private val draftStore: QuizDraftStore,
) : ClearableCache, QuizHistoryReader {
    private val listCache = TtlCache<Int, List<QuizSummary>>(ttlMillis = 30_000)

    suspend fun quizzes(subjectId: Int): Outcome<List<QuizSummary>> =
        listCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("quizzes:list:$subjectId", ListSerializer(QuizSummary.serializer())) {
                apiCall { api.quizzes(subjectId).data }
            }
        }

    suspend fun startAttempt(quizId: Int): Outcome<QuizAttemptStart> =
        apiCall { api.startQuizAttempt(quizId) }

    override suspend fun myAttempts(quizId: Int): Outcome<List<AttemptResult>> =
        apiCall { api.myQuizAttempts(quizId) }

    /** Best-effort draft autosave; answers keyed by question id. */
    suspend fun saveDraft(attemptId: Int, answers: Map<Int, List<Int>>): Outcome<Unit> =
        apiCall { api.saveQuizDraft(attemptId, SaveDraftRequest(answers.mapKeys { it.key.toString() })) }.toUnit()

    /** Crash-safe local mirror of the answers, written on every change (cheap). */
    suspend fun saveLocalDraft(attemptId: Int, answers: Map<Int, List<Int>>) =
        draftStore.save(attemptId, answers)

    /** Local answers persisted before the last server autosave (empty if none). */
    suspend fun loadLocalDraft(attemptId: Int): Map<Int, List<Int>> =
        draftStore.load(attemptId)

    suspend fun submit(attemptId: Int, answers: Map<Int, List<Int>>): Outcome<AttemptResult> {
        val body = QuizSubmitRequest(answers.map { SubmitAnswer(it.key, it.value) })
        val result = apiCall { api.submitQuizAttempt(attemptId, body) }
        if (result is Outcome.Success) {
            listCache.clear()
            offlineCache.invalidate("quizzes:list:")
            // Attempt is finalised — drop its crash-resume mirror.
            draftStore.clear(attemptId)
        }
        return result
    }

    suspend fun result(attemptId: Int): Outcome<AttemptResult> =
        apiCall { api.quizAttemptResult(attemptId) }

    override suspend fun clearCache() {
        listCache.clear()
        draftStore.clearAll()
    }
}
