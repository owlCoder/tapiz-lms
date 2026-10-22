package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.AvailableStudent
import rs.tapizlabs.lms.data.model.AvailableStudentPage
import rs.tapizlabs.lms.data.model.EnrollBulkRequest
import rs.tapizlabs.lms.data.model.EnrollBulkResponse
import rs.tapizlabs.lms.data.model.EnrollStudentRequest
import rs.tapizlabs.lms.data.model.EnrolledStudent
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.model.UpdateSubjectRequest
import rs.tapizlabs.lms.data.remote.AssistantApi
import rs.tapizlms.sdk.generated.apis.SubjectsApi
import rs.tapizlms.sdk.generated.models.SubjectGetAvailableStudents200ResponseDataInner
import rs.tapizlms.sdk.generated.models.SubjectGetMy200ResponseInner
import rs.tapizlms.sdk.generated.models.SubjectGetStudents200ResponseInner
import rs.tapizlms.sdk.generated.models.SubjectGetStudents200ResponseInnerStudent
import rs.tapizlms.sdk.generated.models.SubjectUpdateRequest
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Assistant subjects + roster management. List reads are cached briefly (lists
 * change rarely between visits); every mutation invalidates the affected caches
 * so the next read reflects the change. Mirrors the student repos' conventions
 * (TtlCache, `apiCall`, offline fallback, `clearCache()` on logout).
 *
 * mySubjects/myInactiveSubjects/updateSubject/archiveSubject/activateSubject/
 * enrolledStudents/availableStudents/unenrollStudent migrated to the generated
 * SubjectsApi. enroll()/enrollBulk() stay on AssistantApi: their request bodies
 * (`studentId`/`studentIds`) are typed `z.union([number, numeric-string])` in the
 * Zod contract (subjectSchemas.ts) to preserve legacy behavior, which
 * openapi-generator turns into an empty placeholder class
 * (SubjectEnrollStudentRequestStudentId, zero properties) that can't carry an
 * actual id — unusable until that schema/codegen gap is addressed (same issue as
 * AssistantAttendanceRepository's generateSession/invalidateSession).
 */
@Singleton
class AssistantSubjectsRepository @Inject constructor(
    private val api: AssistantApi,
    private val subjectsApi: SubjectsApi,
    private val studentsApi: rs.tapizlms.sdk.generated.apis.StudentsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val subjectsCache = TtlCache<Boolean, List<Subject>>(ttlMillis = 120_000)
    private val rosterCache = TtlCache<Int, List<EnrolledStudent>>(ttlMillis = 120_000)
    private val studentsCountCache = TtlCache<Unit, Int>(ttlMillis = 300_000)

    /** [archived] = false → active subjects, true → archived. */
    suspend fun subjects(archived: Boolean): Outcome<List<Subject>> =
        subjectsCache.getOrLoad(archived) {
            val key = if (archived) "assistant:subjects:inactive" else "assistant:subjects:active"
            offlineCache.getOrFetch(key, ListSerializer(Subject.serializer())) {
                apiCall {
                    val response = if (archived) subjectsApi.subjectGetMyInactive() else subjectsApi.subjectGetMy()
                    if (!response.isSuccessful) throw HttpException(response)
                    val opName = if (archived) "subjectGetMyInactive" else "subjectGetMy"
                    requireNotNull(response.body()) { "$opName: successful response with null body" }
                        .map(::toSubject)
                }
            }
        }

    suspend fun updateSubject(id: Int, body: UpdateSubjectRequest): Outcome<Subject> =
        apiCall {
            val response = subjectsApi.subjectUpdate(
                id,
                SubjectUpdateRequest(
                    name = body.name,
                    code = body.code,
                    academicYear = body.academicYear,
                    absenceThreshold = body.absenceThreshold,
                    sessionTypeLimits = body.sessionTypeLimits,
                    smer = body.smer,
                    allowSelfEnrollment = body.allowSelfEnrollment,
                ),
            )
            if (!response.isSuccessful) throw HttpException(response)
            toSubject(requireNotNull(response.body()) { "subjectUpdate: successful response with null body" })
        }.also { if (it is Outcome.Success) invalidateSubjects() }

    suspend fun archiveSubject(id: Int): Outcome<Unit> =
        apiCall {
            val response = subjectsApi.subjectDeactivate(id)
            if (!response.isSuccessful) throw HttpException(response)
        }.toUnit().also { if (it is Outcome.Success) invalidateSubjects() }

    suspend fun activateSubject(id: Int): Outcome<Unit> =
        apiCall {
            val response = subjectsApi.subjectActivate(id)
            if (!response.isSuccessful) throw HttpException(response)
        }.toUnit().also { if (it is Outcome.Success) invalidateSubjects() }

    // ── Roster ──────────────────────────────────────────────────────────────
    suspend fun enrolledStudents(subjectId: Int): Outcome<List<EnrolledStudent>> =
        rosterCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("assistant:roster:$subjectId", ListSerializer(EnrolledStudent.serializer())) {
                apiCall {
                    val response = subjectsApi.subjectGetStudents(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "subjectGetStudents: successful response with null body" }
                        .map(::toEnrolledStudent)
                }
            }
        }

    /** Live picker search — not cached (query-dependent, must stay fresh). */
    suspend fun availableStudents(subjectId: Int, search: String?, page: Int = 1): Outcome<AvailableStudentPage> =
        apiCall {
            val response = subjectsApi.subjectGetAvailableStudents(
                subjectId = subjectId,
                page = page,
                search = search?.takeIf { it.isNotBlank() },
            )
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "subjectGetAvailableStudents: successful response with null body" }
            AvailableStudentPage(
                data = body.data.map(::toAvailableStudent),
                total = body.total,
                page = body.page,
                limit = body.limit,
                totalPages = body.totalPages,
            )
        }

    suspend fun enroll(subjectId: Int, studentId: Int): Outcome<Unit> =
        apiCall { api.enrollStudent(subjectId, EnrollStudentRequest(studentId)) }.toUnit()
            .also { if (it is Outcome.Success) invalidateRoster(subjectId) }

    suspend fun enrollBulk(subjectId: Int, studentIds: List<Int>): Outcome<EnrollBulkResponse> =
        apiCall { api.enrollBulk(subjectId, EnrollBulkRequest(studentIds)) }
            .also { if (it is Outcome.Success) invalidateRoster(subjectId) }

    suspend fun unenroll(subjectId: Int, studentId: Int): Outcome<Unit> =
        apiCall {
            val response = subjectsApi.subjectUnenrollStudent(subjectId, studentId)
            if (!response.isSuccessful) throw HttpException(response)
        }.toUnit().also { if (it is Outcome.Success) invalidateRoster(subjectId) }

    /**
     * Total registered students, for the dashboard KPI card — mirrors web's
     * `useStudents(1,1).total` (a page-size-1 request purely to read the total).
     */
    suspend fun registeredStudentsCount(): Outcome<Int> =
        studentsCountCache.getOrLoad(Unit) {
            apiCall {
                val response = studentsApi.studentList(page = 1, limit = 1)
                if (!response.isSuccessful) throw HttpException(response)
                requireNotNull(response.body()) { "studentList: successful response with null body" }.total
            }
        }

    private suspend fun invalidateSubjects() {
        subjectsCache.clear()
        offlineCache.invalidate("assistant:subjects")
    }

    suspend fun refreshEnrolledStudents(subjectId: Int) = invalidateRoster(subjectId)

    private suspend fun invalidateRoster(subjectId: Int) {
        rosterCache.invalidate(subjectId)
        offlineCache.invalidate("assistant:roster:$subjectId")
    }

    override suspend fun clearCache() {
        subjectsCache.clear()
        rosterCache.clear()
        studentsCountCache.clear()
    }
}

private fun toSubject(row: SubjectGetMy200ResponseInner): Subject = Subject(
    id = row.id,
    name = row.name,
    code = row.code,
    academicYear = row.academicYear,
    smer = row.smer,
    isActive = row.isActive,
    allowSelfEnrollment = row.allowSelfEnrollment,
    sortOrder = row.sortOrder,
    weeklyHours = row.weeklyHours,
    studyProgramId = row.studyProgramId,
    minAttendancePct = row.minAttendancePct,
    qrRotateIntervalSec = row.qrRotateIntervalSec,
    enrollCode = row.enrollCode,
    absenceThreshold = row.absenceThreshold,
    sessionTypeLimits = row.sessionTypeLimits,
)

private fun toEnrolledStudent(row: SubjectGetStudents200ResponseInner): EnrolledStudent = EnrolledStudent(
    id = row.id,
    enrolledAt = row.enrolledAt,
    student = toStudentRef(row.student),
)

private fun toStudentRef(row: SubjectGetStudents200ResponseInnerStudent): StudentRef = StudentRef(
    id = row.id,
    firstName = row.firstName,
    lastName = row.lastName,
    indexNumber = row.indexNumber,
    smer = row.smer,
    enrollmentYear = row.enrollmentYear,
    grupa = row.grupa,
)

private fun toAvailableStudent(row: SubjectGetAvailableStudents200ResponseDataInner): AvailableStudent = AvailableStudent(
    id = row.id,
    firstName = row.firstName,
    lastName = row.lastName,
    indexNumber = row.indexNumber,
    smer = row.smer,
    enrollmentYear = row.enrollmentYear,
)
