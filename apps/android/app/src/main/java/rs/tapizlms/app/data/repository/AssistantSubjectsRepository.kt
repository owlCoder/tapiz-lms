package rs.tapizlms.app.data.repository

import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.AvailableStudentPage
import rs.tapizlms.app.data.model.EnrollBulkRequest
import rs.tapizlms.app.data.model.EnrollBulkResponse
import rs.tapizlms.app.data.model.EnrollStudentRequest
import rs.tapizlms.app.data.model.EnrolledStudent
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.model.UpdateSubjectRequest
import rs.tapizlms.app.data.remote.AssistantApi
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Assistant subjects + roster management. List reads are cached briefly (lists
 * change rarely between visits); every mutation invalidates the affected caches
 * so the next read reflects the change. Mirrors the student repos' conventions
 * (TtlCache, `apiCall`, offline fallback, `clearCache()` on logout).
 */
@Singleton
class AssistantSubjectsRepository @Inject constructor(
    private val api: AssistantApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val subjectsCache = TtlCache<Boolean, List<Subject>>(ttlMillis = 120_000)
    private val rosterCache = TtlCache<Int, List<EnrolledStudent>>(ttlMillis = 120_000)

    /** [archived] = false → active subjects, true → archived. */
    suspend fun subjects(archived: Boolean): Outcome<List<Subject>> =
        subjectsCache.getOrLoad(archived) {
            val key = if (archived) "assistant:subjects:inactive" else "assistant:subjects:active"
            offlineCache.getOrFetch(key, ListSerializer(Subject.serializer())) {
                apiCall { if (archived) api.myInactiveSubjects() else api.mySubjects() }
            }
        }

    suspend fun updateSubject(id: Int, body: UpdateSubjectRequest): Outcome<Subject> =
        apiCall { api.updateSubject(id, body) }.also { if (it is Outcome.Success) invalidateSubjects() }

    suspend fun archiveSubject(id: Int): Outcome<Unit> =
        apiCall { api.archiveSubject(id) }.toUnit().also { if (it is Outcome.Success) invalidateSubjects() }

    suspend fun activateSubject(id: Int): Outcome<Unit> =
        apiCall { api.activateSubject(id) }.toUnit().also { if (it is Outcome.Success) invalidateSubjects() }

    // ── Roster ──────────────────────────────────────────────────────────────
    suspend fun enrolledStudents(subjectId: Int): Outcome<List<EnrolledStudent>> =
        rosterCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("assistant:roster:$subjectId", ListSerializer(EnrolledStudent.serializer())) {
                apiCall { api.enrolledStudents(subjectId) }
            }
        }

    /** Live picker search — not cached (query-dependent, must stay fresh). */
    suspend fun availableStudents(subjectId: Int, search: String?, page: Int = 1): Outcome<AvailableStudentPage> =
        apiCall { api.availableStudents(subjectId, search?.takeIf { it.isNotBlank() }, page) }

    suspend fun enroll(subjectId: Int, studentId: Int): Outcome<Unit> =
        apiCall { api.enrollStudent(subjectId, EnrollStudentRequest(studentId)) }.toUnit()
            .also { if (it is Outcome.Success) invalidateRoster(subjectId) }

    suspend fun enrollBulk(subjectId: Int, studentIds: List<Int>): Outcome<EnrollBulkResponse> =
        apiCall { api.enrollBulk(subjectId, EnrollBulkRequest(studentIds)) }
            .also { if (it is Outcome.Success) invalidateRoster(subjectId) }

    suspend fun unenroll(subjectId: Int, studentId: Int): Outcome<Unit> =
        apiCall { api.unenrollStudent(subjectId, studentId) }.toUnit()
            .also { if (it is Outcome.Success) invalidateRoster(subjectId) }

    private suspend fun invalidateSubjects() {
        subjectsCache.clear()
        offlineCache.invalidate("assistant:subjects")
    }

    private suspend fun invalidateRoster(subjectId: Int) {
        rosterCache.invalidate(subjectId)
        offlineCache.invalidate("assistant:roster:$subjectId")
    }

    override suspend fun clearCache() {
        subjectsCache.clear()
        rosterCache.clear()
    }
}
