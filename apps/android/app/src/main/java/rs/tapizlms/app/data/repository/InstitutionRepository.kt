package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.Faculty
import rs.tapizlms.app.data.model.StudyProgram
import rs.tapizlms.app.data.model.University
import rs.tapizlms.app.data.remote.TapizApi
import rs.tapizlms.app.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Public institution lookups for registration (universities → faculties →
 * study programs). Cached for the session since this reference data is static.
 */
@Singleton
class InstitutionRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val universitiesCache = TtlCache<String, List<University>>(ttlMillis = 30 * 60_000)
    private val facultiesCache = TtlCache<Int, List<Faculty>>(ttlMillis = 30 * 60_000)
    private val programsCache = TtlCache<Int, List<StudyProgram>>(ttlMillis = 30 * 60_000)

    suspend fun universities(): Outcome<List<University>> =
        universitiesCache.getOrLoad("all") {
            offlineCache.getOrFetch("institutions:universities", ListSerializer(University.serializer())) {
                apiCall { api.universities() }
            }
        }

    suspend fun faculties(universityId: Int): Outcome<List<Faculty>> =
        facultiesCache.getOrLoad(universityId) {
            offlineCache.getOrFetch("institutions:faculties:$universityId", ListSerializer(Faculty.serializer())) {
                apiCall { api.faculties(universityId) }
            }
        }

    suspend fun studyPrograms(facultyId: Int): Outcome<List<StudyProgram>> =
        programsCache.getOrLoad(facultyId) {
            offlineCache.getOrFetch("institutions:programs:$facultyId", ListSerializer(StudyProgram.serializer())) {
                apiCall { api.studyPrograms(facultyId) }
            }
        }

    /** Drop all cached reference data — called on logout. */
    override suspend fun clearCache() {
        universitiesCache.clear()
        facultiesCache.clear()
        programsCache.clear()
    }
}
