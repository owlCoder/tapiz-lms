package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.StudentScoreSubject
import site.tapiz.student.data.model.StudentSheetView
import site.tapiz.student.data.remote.TapizApi
import site.tapiz.student.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Score sheets ("Moji poeni") for the logged-in student. Read-only — points are
 * computed server-side. Cached briefly so revisiting the screen doesn't re-hit
 * the API; scores change rarely, so a 2-minute TTL mirrors the web staleTime.
 */
@Singleton
class ScoreRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) {
    private val subjectsCache = TtlCache<String, List<StudentScoreSubject>>(ttlMillis = 120_000)
    private val sheetCache = TtlCache<Int, StudentSheetView>(ttlMillis = 120_000)

    suspend fun subjects(): Outcome<List<StudentScoreSubject>> =
        subjectsCache.getOrLoad("subjects") {
            offlineCache.getOrFetch("scores:subjects", ListSerializer(StudentScoreSubject.serializer())) {
                apiCall { api.studentScoreSubjects() }
            }
        }

    suspend fun sheet(sheetId: Int): Outcome<StudentSheetView> =
        sheetCache.getOrLoad(sheetId) {
            offlineCache.getOrFetch("scores:sheet:$sheetId", StudentSheetView.serializer()) {
                apiCall { api.studentScoreSheet(sheetId) }
            }
        }

    /** Drop caches so the next read refetches (pull-to-refresh). */
    suspend fun invalidate() {
        subjectsCache.clear()
        sheetCache.clear()
    }

    /** Clears cached scores — call on logout. */
    suspend fun clearCache() = invalidate()
}
