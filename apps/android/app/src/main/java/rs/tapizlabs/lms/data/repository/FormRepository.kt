package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.json.JsonElement
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.StudentFormResponse
import rs.tapizlabs.lms.data.model.StudentFormSubmitRequest
import rs.tapizlabs.lms.data.model.StudentFormSummary
import rs.tapizlabs.lms.data.model.StudentFormView
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlms.sdk.generated.apis.FormsApi
import rs.tapizlms.sdk.generated.models.FormListOpenForSubject200ResponseInner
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
    private val formsApi: FormsApi,
    private val json: kotlinx.serialization.json.Json,
) : ClearableCache {
    private val listCache = TtlCache<Int, List<StudentFormSummary>>(ttlMillis = 60_000)

    // Uses the generated `FormsApi` instead of the hand-written `TapizApi.openSubjectForms()`.
    // formView/myResponse/submit stay on TapizApi: their payloads carry dynamic per-question
    // answer/option shapes that are excluded from Android codegen (see formContracts.ts).
    suspend fun openForms(subjectId: Int): Outcome<List<StudentFormSummary>> =
        listCache.getOrLoad(subjectId) {
            apiCall {
                val response = formsApi.formListOpenForSubject(subjectId)
                if (!response.isSuccessful) throw HttpException(response)
                requireNotNull(response.body()) { "formListOpenForSubject: successful response with null body" }
                    .map(::toStudentFormSummary)
            }
        }

    suspend fun formView(formId: Int): Outcome<StudentFormView> =
        apiCall { api.studentFormView(formId) }

    suspend fun myResponse(formId: Int): Outcome<StudentFormResponse?> =
        apiCall {
            val response = api.myFormResponse(formId)
            if (!response.isSuccessful) throw HttpException(response)
            // A nullable top-level Retrofit DTO tries to decode literal null as an object.
            json.decodeFromString<StudentFormResponse?>(requireNotNull(response.body()).string())
        }

    suspend fun submit(formId: Int, subjectId: Int, answers: Map<String, JsonElement>): Outcome<Unit> =
        when (val r = apiCall { api.submitFormAuth(formId, StudentFormSubmitRequest(answers)) }) {
            is Outcome.Success -> { listCache.invalidate(subjectId); Outcome.Success(Unit) }
            is Outcome.Failure -> r
        }

    override suspend fun clearCache() = listCache.clear()
}

private fun toStudentFormSummary(row: FormListOpenForSubject200ResponseInner): StudentFormSummary = StudentFormSummary(
    id = row.id,
    title = row.title,
    description = row.description,
    subjectId = row.subjectId,
    openAt = row.openAt,
    closeAt = row.closeAt,
    createdAt = row.createdAt,
    hasResponded = row.hasResponded,
    responseId = row.responseId,
)
