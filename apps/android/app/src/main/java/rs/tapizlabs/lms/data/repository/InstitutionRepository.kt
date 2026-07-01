package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.Faculty
import rs.tapizlabs.lms.data.model.StudyProgram
import rs.tapizlabs.lms.data.model.University
import rs.tapizlabs.lms.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlms.sdk.generated.apis.InstitutionsApi
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListStudyProgramsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Public institution lookups for registration (universities → faculties →
 * study programs). Cached for the session since this reference data is static.
 *
 * Uses the generated `InstitutionsApi` instead of the hand-written
 * `TapizApi.universities()`/`faculties()`/`studyPrograms()`. The generated wire DTOs are
 * strict; mapped onto the app's existing tolerant models so UI/domain code and the offline
 * cache shape are unchanged.
 */
@Singleton
class InstitutionRepository @Inject constructor(
    private val institutionsApi: InstitutionsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val universitiesCache = TtlCache<String, List<University>>(ttlMillis = 30 * 60_000)
    private val facultiesCache = TtlCache<Int, List<Faculty>>(ttlMillis = 30 * 60_000)
    private val programsCache = TtlCache<Int, List<StudyProgram>>(ttlMillis = 30 * 60_000)

    suspend fun universities(): Outcome<List<University>> =
        universitiesCache.getOrLoad("all") {
            offlineCache.getOrFetch("institutions:universities", ListSerializer(University.serializer())) {
                apiCall {
                    val response = institutionsApi.institutionListUniversities()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "institutionListUniversities: successful response with null body" }
                        .map(::toUniversity)
                }
            }
        }

    suspend fun faculties(universityId: Int): Outcome<List<Faculty>> =
        facultiesCache.getOrLoad(universityId) {
            offlineCache.getOrFetch("institutions:faculties:$universityId", ListSerializer(Faculty.serializer())) {
                apiCall {
                    val response = institutionsApi.institutionListFacultiesByUniversity(universityId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "institutionListFacultiesByUniversity: successful response with null body" }
                        .map(::toFaculty)
                }
            }
        }

    suspend fun studyPrograms(facultyId: Int): Outcome<List<StudyProgram>> =
        programsCache.getOrLoad(facultyId) {
            offlineCache.getOrFetch("institutions:programs:$facultyId", ListSerializer(StudyProgram.serializer())) {
                apiCall {
                    val response = institutionsApi.institutionListStudyProgramsByFaculty(facultyId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "institutionListStudyProgramsByFaculty: successful response with null body" }
                        .map(::toStudyProgram)
                }
            }
        }

    /** Drop all cached reference data — called on logout. */
    override suspend fun clearCache() {
        universitiesCache.clear()
        facultiesCache.clear()
        programsCache.clear()
    }
}

private fun toUniversity(row: InstitutionListUniversities200ResponseInner): University = University(
    id = row.id.toInt(),
    name = row.name,
    shortName = row.shortName,
)

private fun toFaculty(row: InstitutionListFacultiesByUniversity200ResponseInner): Faculty = Faculty(
    id = row.id.toInt(),
    universityId = row.universityId.toInt(),
    name = row.name,
    shortName = row.shortName,
)

private fun toStudyProgram(row: InstitutionListStudyProgramsByFaculty200ResponseInner): StudyProgram = StudyProgram(
    id = row.id.toInt(),
    facultyId = row.facultyId.toInt(),
    name = row.name,
    shortName = row.shortName,
    fullName = row.fullName,
    englishName = row.englishName,
)
