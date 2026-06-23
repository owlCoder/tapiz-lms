package rs.tapizlms.app.data.repository

import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.AssistantScoreSheet
import rs.tapizlms.app.data.model.AssistantSheetView
import rs.tapizlms.app.data.model.FormDetail
import rs.tapizlms.app.data.model.FormResponseStats
import rs.tapizlms.app.data.model.FormResponses
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.data.model.SetScoreCellRequest
import rs.tapizlms.app.data.remote.AssistantApi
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
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val sheetsCache = TtlCache<Int, List<AssistantScoreSheet>>(ttlMillis = 120_000)
    private val sheetCache = TtlCache<Int, AssistantSheetView>(ttlMillis = 120_000)
    private val formsCache = TtlCache<String, List<FormSummary>>(ttlMillis = 120_000)
    private val formCache = TtlCache<Int, FormDetail>(ttlMillis = 120_000)

    suspend fun scoreSheets(subjectId: Int): Outcome<List<AssistantScoreSheet>> =
        sheetsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("assistant:sheets:$subjectId", ListSerializer(AssistantScoreSheet.serializer())) {
                apiCall { api.scoreSheets(subjectId) }
            }
        }

    suspend fun scoreSheet(sheetId: Int): Outcome<AssistantSheetView> =
        sheetCache.getOrLoad(sheetId) {
            offlineCache.getOrFetch("assistant:sheet:$sheetId", AssistantSheetView.serializer()) {
                apiCall { api.scoreSheet(sheetId) }
            }
        }

    suspend fun setScoreCells(
        sheetId: Int,
        rowId: Int,
        values: Map<Int, String>,
    ): Outcome<Unit> {
        values.forEach { (columnId, value) ->
            when (val result = apiCall { api.setScoreCell(SetScoreCellRequest(rowId, columnId, value)) }) {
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
