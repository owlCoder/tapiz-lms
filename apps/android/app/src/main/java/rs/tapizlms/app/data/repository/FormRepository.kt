package rs.tapizlms.app.data.repository

import kotlinx.serialization.json.JsonElement
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.StudentFormResponse
import rs.tapizlms.app.data.model.StudentFormSubmitRequest
import rs.tapizlms.app.data.model.StudentFormSummary
import rs.tapizlms.app.data.model.StudentFormView
import rs.tapizlms.app.data.remote.TapizApi
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Subject-linked forms a student sees and fills. The per-subject list is cached
 * briefly (changes rarely); the fill view and the student's own response are
 * fetched fresh so submitting immediately reflects the new state. Submitting
 * invalidates the subject's list so the "Popunjeno" badge updates.
 */
@Singleton
class FormRepository @Inject constructor(
    private val api: TapizApi,
) : ClearableCache {
    private val listCache = TtlCache<Int, List<StudentFormSummary>>(ttlMillis = 60_000)

    suspend fun openForms(subjectId: Int): Outcome<List<StudentFormSummary>> =
        listCache.getOrLoad(subjectId) { apiCall { api.openSubjectForms(subjectId) } }

    suspend fun formView(formId: Int): Outcome<StudentFormView> =
        apiCall { api.studentFormView(formId) }

    suspend fun myResponse(formId: Int): Outcome<StudentFormResponse?> =
        apiCall { api.myFormResponse(formId) }

    suspend fun submit(formId: Int, subjectId: Int, answers: Map<String, JsonElement>): Outcome<Unit> =
        when (val r = apiCall { api.submitFormAuth(formId, StudentFormSubmitRequest(answers)) }) {
            is Outcome.Success -> { listCache.invalidate(subjectId); Outcome.Success(Unit) }
            is Outcome.Failure -> r
        }

    override suspend fun clearCache() = listCache.clear()
}
