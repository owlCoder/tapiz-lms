package rs.tapizlms.app.data.repository

import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.AssistantScoreRow
import rs.tapizlms.app.data.model.AssistantScoreSheet
import rs.tapizlms.app.data.model.AssistantSheetView
import rs.tapizlms.app.data.model.FormDetail
import rs.tapizlms.app.data.model.FormResponseStats
import rs.tapizlms.app.data.model.FormResponses
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.data.model.ScoreColumn
import rs.tapizlms.app.data.model.ScoreSubjectRef
import rs.tapizlms.app.data.remote.AssistantApi
import rs.tapizlms.sdk.generated.apis.ScoresheetApi
import rs.tapizlms.sdk.generated.models.ScoreSheetGet200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetGet200ResponseRowsInner
import rs.tapizlms.sdk.generated.models.ScoreSheetList200ResponseInner
import rs.tapizlms.sdk.generated.models.ScoreSheetSetCellRequest
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSheet200ResponseColumnsInner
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
                is Outcome.Success -> Unit
                is Outcome.Failure -> return result
            }
        }
        sheetCache.invalidate(sheetId)
        offlineCache.invalidate("assistant:sheet:$sheetId")
        return Outcome.Success(Unit)
    }

    suspend fun forms(): Outcome<List<FormSummary>> =
        formsCache.getOrLoad("all") {
            offlineCache.getOrFetch("assistant:forms", ListSerializer(FormSummary.serializer())) {
                apiCall { api.forms() }
            }
        }

    suspend fun form(formId: Int): Outcome<FormDetail> =
        formCache.getOrLoad(formId) { apiCall { api.form(formId) } }

    suspend fun formResponses(formId: Int): Outcome<FormResponses> = apiCall { api.formResponses(formId) }

    suspend fun formResponseStats(formId: Int): Outcome<FormResponseStats> = apiCall { api.formResponseStats(formId) }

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

private fun toScoreColumn(row: ScoreSheetStudentSheet200ResponseColumnsInner): ScoreColumn = ScoreColumn(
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
