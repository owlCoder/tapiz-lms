package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.Faculty
import site.tapiz.student.data.model.StudyProgram
import site.tapiz.student.data.model.University
import site.tapiz.student.data.remote.TapizApi
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Public institution lookups for registration (universities → faculties →
 * study programs). Cached for the session since this reference data is static.
 */
@Singleton
class InstitutionRepository @Inject constructor(
    private val api: TapizApi,
) {
    private val universitiesCache = TtlCache<String, List<University>>(ttlMillis = 30 * 60_000)
    private val facultiesCache = TtlCache<Int, List<Faculty>>(ttlMillis = 30 * 60_000)
    private val programsCache = TtlCache<Int, List<StudyProgram>>(ttlMillis = 30 * 60_000)

    suspend fun universities(): Outcome<List<University>> =
        universitiesCache.getOrLoad("all") { apiCall { api.universities() } }

    suspend fun faculties(universityId: Int): Outcome<List<Faculty>> =
        facultiesCache.getOrLoad(universityId) { apiCall { api.faculties(universityId) } }

    suspend fun studyPrograms(facultyId: Int): Outcome<List<StudyProgram>> =
        programsCache.getOrLoad(facultyId) { apiCall { api.studyPrograms(facultyId) } }

    /** Drop all cached reference data — called on logout. */
    suspend fun clearCache() {
        universitiesCache.clear()
        facultiesCache.clear()
        programsCache.clear()
    }
}
