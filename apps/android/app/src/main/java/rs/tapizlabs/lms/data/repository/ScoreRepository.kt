package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.ScoreColumn
import rs.tapizlabs.lms.data.model.ScoreRow
import rs.tapizlabs.lms.data.model.ScoreSheetRef
import rs.tapizlabs.lms.data.model.ScoreSubjectRef
import rs.tapizlabs.lms.data.model.StudentScoreSubject
import rs.tapizlabs.lms.data.model.StudentSheetView
import rs.tapizlabs.lms.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlms.sdk.generated.apis.ScoresheetApi
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSheet200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSheet200ResponseColumnsInner
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSheet200ResponseRow
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSubjects200ResponseInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Score sheets ("Moji poeni") for the logged-in student. Read-only — points are
 * computed server-side. Cached briefly so revisiting the screen doesn't re-hit
 * the API; scores change rarely, so a 2-minute TTL mirrors the web staleTime.
 */
@Singleton
class ScoreRepository @Inject constructor(
    private val scoresheetApi: ScoresheetApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val subjectsCache = TtlCache<String, List<StudentScoreSubject>>(ttlMillis = 120_000)
    private val sheetCache = TtlCache<Int, StudentSheetView>(ttlMillis = 120_000)

    // Uses the generated `ScoresheetApi` instead of the hand-written
    // `TapizApi.studentScoreSubjects()`/`studentScoreSheet()`. The generated wire DTOs are
    // strict; mapped onto the app's existing tolerant models so UI/domain code and the offline
    // cache shape are unchanged.
    suspend fun subjects(): Outcome<List<StudentScoreSubject>> =
        subjectsCache.getOrLoad("subjects") {
            offlineCache.getOrFetch("scores:subjects", ListSerializer(StudentScoreSubject.serializer())) {
                apiCall {
                    val response = scoresheetApi.scoreSheetStudentSubjects()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "scoreSheetStudentSubjects: successful response with null body" }
                        .map(::toStudentScoreSubject)
                }
            }
        }

    suspend fun sheet(sheetId: Int): Outcome<StudentSheetView> =
        sheetCache.getOrLoad(sheetId) {
            offlineCache.getOrFetch("scores:sheet:$sheetId", StudentSheetView.serializer()) {
                apiCall {
                    val response = scoresheetApi.scoreSheetStudentSheet(sheetId)
                    if (!response.isSuccessful) throw HttpException(response)
                    toStudentSheetView(requireNotNull(response.body()) { "scoreSheetStudentSheet: successful response with null body" })
                }
            }
        }

    /** Drop caches so the next read refetches (pull-to-refresh). */
    suspend fun invalidate() {
        subjectsCache.clear()
        sheetCache.clear()
    }

    /** Clears cached scores — call on logout. */
    override suspend fun clearCache() = invalidate()
}

private fun toStudentScoreSubject(row: ScoreSheetStudentSubjects200ResponseInner): StudentScoreSubject = StudentScoreSubject(
    subject = ScoreSubjectRef(id = row.subject.id, name = row.subject.name, code = row.subject.code),
    sheets = row.sheets.map { ScoreSheetRef(id = it.id, name = it.name, academicYear = it.academicYear) },
)

private fun toStudentSheetView(row: ScoreSheetStudentSheet200Response): StudentSheetView = StudentSheetView(
    sheetId = row.sheetId,
    sheetName = row.sheetName,
    academicYear = row.academicYear,
    subjectName = row.subjectName,
    subjectCode = row.subjectCode,
    columns = row.columns.map(::toScoreColumn),
    row = row.row?.let(::toScoreRow),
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

private fun toScoreRow(row: ScoreSheetStudentSheet200ResponseRow): ScoreRow = ScoreRow(
    computedCells = row.computedCells.mapKeys { (key, _) -> key.toInt() },
)
