package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.AssistantScoreRow
import rs.tapizlabs.lms.data.model.AssistantScoreSheet
import rs.tapizlabs.lms.data.model.AssistantSheetView
import rs.tapizlabs.lms.data.model.FormDetail
import rs.tapizlabs.lms.data.model.FormResponseStats
import rs.tapizlabs.lms.data.model.FormResponses
import rs.tapizlabs.lms.data.model.FormSummary
import rs.tapizlabs.lms.data.model.ScoreColumn
import rs.tapizlabs.lms.data.model.ScoreSubjectRef
import rs.tapizlabs.lms.data.model.FormQuestion
import rs.tapizlabs.lms.data.model.FormQuestionStat
import rs.tapizlabs.lms.data.model.FormQuestionStatOption
import rs.tapizlabs.lms.data.remote.AssistantApi
import rs.tapizlms.sdk.generated.apis.FormsApi
import rs.tapizlms.sdk.generated.apis.ScoresheetApi
import rs.tapizlms.sdk.generated.models.FormCreateRequest
import rs.tapizlms.sdk.generated.models.FormCreateRequestQuestionsInner
import rs.tapizlms.sdk.generated.models.FormGetForAssistant200Response
import rs.tapizlms.sdk.generated.models.FormGetForAssistant200ResponseQuestionsInner
import rs.tapizlms.sdk.generated.models.FormGetResponseStats200Response
import rs.tapizlms.sdk.generated.models.FormGetResponseStats200ResponseQuestionsInner
import rs.tapizlms.sdk.generated.models.FormGetResponseStats200ResponseQuestionsInnerOptionsInner
import rs.tapizlms.sdk.generated.models.FormListForAssistant200ResponseInner
import rs.tapizlms.sdk.generated.models.FormUpdateRequest
import java.time.OffsetDateTime
import rs.tapizlms.sdk.generated.models.ScoreSheetGet200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetGet200ResponseRowsInner
import rs.tapizlms.sdk.generated.models.ScoreSheetList200ResponseInner
import rs.tapizlms.sdk.generated.models.ScoreSheetSetCellRequest
import rs.tapizlms.sdk.generated.models.ScoreSheetGet200ResponseColumnsInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Read-only assistant surfaces: score sheets and forms. All reads (no mutations
 * from mobile — heavy edit stays web-only). Forms are feature-gated ('forms'); a
 * 403 surfaces via [Outcome.Failure.isFeatureLocked] for the UI to lock, not error.
 */
@Singleton
class AssistantReadRepository @Inject constructor(
    private val api: AssistantApi,
    private val scoresheetApi: ScoresheetApi,
    private val formsApi: FormsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val sheetsCache = TtlCache<Int, List<AssistantScoreSheet>>(ttlMillis = 120_000)
    private val sheetCache = TtlCache<Int, AssistantSheetView>(ttlMillis = 120_000)
    private val formsCache = TtlCache<String, List<FormSummary>>(ttlMillis = 120_000)
    private val formCache = TtlCache<Int, FormDetail>(ttlMillis = 120_000)

    // Uses the generated `ScoresheetApi` instead of the hand-written
    // `AssistantApi.scoreSheets()`/`scoreSheet()`/`setScoreCell()`. The generated wire DTOs are
    // strict; mapped onto the app's existing tolerant models so UI/domain code and the offline
    // cache shape are unchanged.
    suspend fun scoreSheets(subjectId: Int): Outcome<List<AssistantScoreSheet>> =
        sheetsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("assistant:sheets:$subjectId", ListSerializer(AssistantScoreSheet.serializer())) {
                apiCall {
                    val response = scoresheetApi.scoreSheetList(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "scoreSheetList: successful response with null body" }
                        .map(::toAssistantScoreSheet)
                }
            }
        }

    suspend fun scoreSheet(sheetId: Int): Outcome<AssistantSheetView> =
        sheetCache.getOrLoad(sheetId) {
            offlineCache.getOrFetch("assistant:sheet:$sheetId", AssistantSheetView.serializer()) {
                apiCall {
                    val response = scoresheetApi.scoreSheetGet(sheetId)
                    if (!response.isSuccessful) throw HttpException(response)
                    toAssistantSheetView(requireNotNull(response.body()) { "scoreSheetGet: successful response with null body" })
                }
            }
        }

    suspend fun setScoreCells(
        sheetId: Int,
        rowId: Int,
        values: Map<Int, String>,
    ): Outcome<Unit> {
        values.forEach { (columnId, value) ->
            val result = apiCall {
                val response = scoresheetApi.scoreSheetSetCell(ScoreSheetSetCellRequest(rowId, columnId, value))
                if (!response.isSuccessful) throw HttpException(response)
            }
            when (result) {
                is Outcome.Success -> {
                    // A later cell may fail after this one committed. Never serve a stale sheet.
                    sheetCache.invalidate(sheetId)
                    offlineCache.invalidate("assistant:sheet:$sheetId")
                }
                is Outcome.Failure -> return result
            }
        }
        return Outcome.Success(Unit)
    }

    // Forms list/detail/stats and the create/update/delete mutations go through the generated
    // `FormsApi` (strict wire DTOs mapped onto the app's tolerant models). Only `formResponses`
    // stays on the hand-written `AssistantApi`: its per-response `answers` map is a genuine
    // `string | string[]` union the Kotlin generator can't represent, so it keeps a JsonElement model.
    suspend fun forms(): Outcome<List<FormSummary>> =
        formsCache.getOrLoad("all") {
            offlineCache.getOrFetch("assistant:forms", ListSerializer(FormSummary.serializer())) {
                apiCall {
                    val response = formsApi.formListForAssistant()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "formListForAssistant: successful response with null body" }
                        .map(::toFormSummary)
                }
            }
        }

    suspend fun form(formId: Int): Outcome<FormDetail> =
        formCache.getOrLoad(formId) {
            apiCall {
                val response = formsApi.formGetForAssistant(formId)
                if (!response.isSuccessful) throw HttpException(response)
                toFormDetail(requireNotNull(response.body()) { "formGetForAssistant: successful response with null body" })
            }
        }

    suspend fun formResponses(formId: Int): Outcome<FormResponses> = apiCall { api.formResponses(formId) }

    suspend fun formResponseStats(formId: Int): Outcome<FormResponseStats> =
        apiCall {
            val response = formsApi.formGetResponseStats(formId)
            if (!response.isSuccessful) throw HttpException(response)
            toFormResponseStats(requireNotNull(response.body()) { "formGetResponseStats: successful response with null body" })
        }

    /** Create a form. Returns the new form id. Invalidates the cached list. */
    suspend fun createForm(input: FormInput): Outcome<Int> =
        when (val r = apiCall {
            val response = formsApi.formCreate(input.toCreateRequest())
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "formCreate: successful response with null body" }.id
        }) {
            is Outcome.Success -> { invalidateForms(); r }
            is Outcome.Failure -> r
        }

    /** Update an existing form. Invalidates the cached list and that form's detail. */
    suspend fun updateForm(formId: Int, input: FormInput): Outcome<Unit> =
        when (val r = apiCall {
            val response = formsApi.formUpdate(formId, input.toUpdateRequest())
            if (!response.isSuccessful) throw HttpException(response)
        }) {
            is Outcome.Success -> { invalidateForms(); formCache.invalidate(formId); r }
            is Outcome.Failure -> r
        }

    suspend fun deleteForm(formId: Int): Outcome<Unit> =
        when (val r = apiCall {
            val response = formsApi.formDelete(formId)
            if (!response.isSuccessful) throw HttpException(response)
        }) {
            is Outcome.Success -> { invalidateForms(); formCache.invalidate(formId); r }
            is Outcome.Failure -> r
        }

    private suspend fun invalidateForms() {
        formsCache.clear()
        offlineCache.invalidate("assistant:forms")
    }

    override suspend fun clearCache() {
        sheetsCache.clear()
        sheetCache.clear()
        formsCache.clear()
        formCache.clear()
    }
}

private fun toAssistantScoreSheet(row: ScoreSheetList200ResponseInner): AssistantScoreSheet = AssistantScoreSheet(
    id = row.id,
    name = row.name,
    academicYear = row.academicYear,
    isActive = row.isActive,
    isLocked = row.isLocked,
)

private fun toAssistantSheetView(row: ScoreSheetGet200Response): AssistantSheetView = AssistantSheetView(
    id = row.id,
    name = row.name,
    academicYear = row.academicYear,
    isLocked = row.isLocked ?: false,
    subject = ScoreSubjectRef(id = row.subject.id, name = row.subject.name, code = row.subject.code),
    columns = row.columns.map(::toScoreColumn),
    rows = row.rows.map(::toAssistantScoreRow),
)

private fun toScoreColumn(row: ScoreSheetGet200ResponseColumnsInner): ScoreColumn = ScoreColumn(
    id = row.id,
    name = row.name,
    type = row.type.value,
    maxPoints = row.maxPoints?.toDouble(),
    passThreshold = row.passThreshold?.toDouble(),
    position = row.position,
    formula = row.formula,
)

private fun toAssistantScoreRow(row: ScoreSheetGet200ResponseRowsInner): AssistantScoreRow = AssistantScoreRow(
    id = row.id,
    position = row.position,
    studentId = row.studentId,
    studentName = row.studentName,
    indexNumber = row.indexNumber,
    transferredFromYear = row.transferredFromYear,
    computedCells = row.computedCells.mapKeys { (key, _) -> key.toInt() },
)

// ── Forms: generated wire DTOs → app models ──────────────────────────────────

private fun toFormSummary(row: FormListForAssistant200ResponseInner): FormSummary = FormSummary(
    id = row.id,
    title = row.title,
    description = row.description,
    isActive = row.isActive,
    isResultsPublic = row.isResultsPublic,
    openAt = row.openAt,
    closeAt = row.closeAt,
    createdAt = row.createdAt,
    responses = row.responses,
    subjectId = row.subjectId,
    permission = row.permission.value,
)

private fun toFormDetail(row: FormGetForAssistant200Response): FormDetail = FormDetail(
    id = row.id,
    title = row.title,
    description = row.description,
    isActive = row.isActive,
    isResultsPublic = row.isResultsPublic,
    openAt = row.openAt,
    closeAt = row.closeAt,
    createdAt = row.createdAt,
    subjectId = row.subjectId,
    permission = row.permission.value,
    questions = row.questions.map(::toFormQuestion),
)

private fun toFormQuestion(q: FormGetForAssistant200ResponseQuestionsInner): FormQuestion = FormQuestion(
    id = q.id,
    label = q.label,
    type = q.type,
    required = q.required,
    options = q.options,
    position = q.position,
)

private fun toFormResponseStats(row: FormGetResponseStats200Response): FormResponseStats = FormResponseStats(
    questions = row.questions.map(::toFormQuestionStat),
)

private fun toFormQuestionStat(q: FormGetResponseStats200ResponseQuestionsInner): FormQuestionStat = FormQuestionStat(
    id = q.id,
    text = q.text,
    type = q.type,
    totalResponses = q.totalResponses,
    options = q.options?.map(::toFormQuestionStatOption),
    answers = q.answers,
)

private fun toFormQuestionStatOption(o: FormGetResponseStats200ResponseQuestionsInnerOptionsInner): FormQuestionStatOption =
    FormQuestionStatOption(text = o.text, count = o.count, percentage = o.percentage.toDouble())

/** A single question as authored in the mobile builder. */
data class QuestionInput(
    val id: Int? = null,
    val label: String,
    val type: String,
    val required: Boolean,
    val options: List<String>,
    val position: Int,
)

/** Create/update payload authored in the mobile form builder. */
data class FormInput(
    val title: String,
    val description: String?,
    val subjectId: Int?,
    val openAt: String?,
    val closeAt: String?,
    val isActive: Boolean? = null,
    val questions: List<QuestionInput>,
)

private fun QuestionInput.toWire(): FormCreateRequestQuestionsInner = FormCreateRequestQuestionsInner(
    label = label,
    type = type,
    required = required,
    id = id,
    options = options,
    position = position,
)

private fun FormInput.toCreateRequest(): FormCreateRequest = FormCreateRequest(
    title = title,
    description = description,
    subjectId = subjectId,
    questions = questions.map { it.toWire() },
    openAt = openAt?.let(OffsetDateTime::parse),
    closeAt = closeAt?.let(OffsetDateTime::parse),
)

private fun FormInput.toUpdateRequest(): FormUpdateRequest = FormUpdateRequest(
    title = title,
    description = description,
    questions = questions.map { it.toWire() },
    isActive = isActive,
    openAt = openAt?.let(OffsetDateTime::parse),
    closeAt = closeAt?.let(OffsetDateTime::parse),
)
