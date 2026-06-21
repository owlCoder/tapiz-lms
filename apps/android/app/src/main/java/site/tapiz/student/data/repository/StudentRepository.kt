package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MyAttendanceResponse
import site.tapiz.student.data.model.ScanRequest
import site.tapiz.student.data.model.Session
import site.tapiz.student.data.model.Subject
import site.tapiz.student.data.remote.TapizApi
import site.tapiz.student.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Subjects, sessions, materials and attendance for the logged-in student.
 *
 * Reads go through short-lived in-memory caches so revisiting a screen (or the
 * dashboard fanning out across all subjects) does not re-hit the REST API every
 * time — this keeps load (and DB connections) off the backend. Mutations
 * invalidate the relevant cache entries so the UI still reflects fresh state.
 */
@Singleton
class StudentRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) {
    private val subjectsCache = TtlCache<String, List<Subject>>(ttlMillis = 60_000)
    private val sessionsCache = TtlCache<Int, List<Session>>(ttlMillis = 60_000)
    private val materialsCache = TtlCache<Int, List<Material>>(ttlMillis = 60_000)
    private val attendanceCache = TtlCache<Int, MyAttendanceResponse>(ttlMillis = 30_000)

    suspend fun enrolledSubjects(): Outcome<List<Subject>> =
        subjectsCache.getOrLoad("enrolled") {
            offlineCache.getOrFetch("student:subjects:enrolled", ListSerializer(Subject.serializer())) {
                apiCall { api.enrolledSubjects() }
            }
        }

    suspend fun browsableSubjects(): Outcome<List<Subject>> =
        subjectsCache.getOrLoad("browsable") {
            offlineCache.getOrFetch("student:subjects:browsable", ListSerializer(Subject.serializer())) {
                apiCall { api.browsableSubjects() }
            }
        }

    /** Drop the subject lists so the next read refetches (pull-to-refresh). */
    suspend fun invalidateSubjects() {
        subjectsCache.invalidate("enrolled")
        subjectsCache.invalidate("browsable")
    }

    /** Drop subjects + attendance so the next read refetches (pull-to-refresh). */
    suspend fun invalidateAttendance() {
        subjectsCache.invalidate("enrolled")
        attendanceCache.clear()
    }

    suspend fun selfEnroll(subjectId: Int): Outcome<Unit> =
        when (val r = apiCall { api.selfEnroll(subjectId) }) {
            is Outcome.Success -> {
                // Enrolment changes both lists — drop them so the next read refetches.
                subjectsCache.invalidate("enrolled")
                subjectsCache.invalidate("browsable")
                offlineCache.invalidate("student:subjects:")
                Outcome.Success(Unit)
            }
            is Outcome.Failure -> r
        }

    suspend fun sessions(subjectId: Int): Outcome<List<Session>> =
        sessionsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:sessions:$subjectId", ListSerializer(Session.serializer())) {
                apiCall { api.studentSessions(subjectId) }
            }
        }

    suspend fun materials(subjectId: Int): Outcome<List<Material>> =
        materialsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:materials:$subjectId", ListSerializer(Material.serializer())) {
                apiCall { api.materials(subjectId) }
            }
        }

    /** Streams an attachment's bytes (not cached — large + one-shot). */
    suspend fun downloadAttachment(attachmentId: Int): Outcome<okhttp3.ResponseBody> =
        apiCall { api.downloadAttachment(attachmentId) }

    suspend fun attendance(subjectId: Int): Outcome<MyAttendanceResponse> =
        attendanceCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:attendance:$subjectId", MyAttendanceResponse.serializer()) {
                apiCall { api.myAttendance(subjectId) }
            }
        }

    suspend fun scan(sessionId: Int, token: String): Outcome<Unit> =
        when (val r = apiCall { api.scanAttendance(ScanRequest(sessionId, token)) }) {
            is Outcome.Success -> {
                // A successful check-in changes attendance everywhere; clear it.
                attendanceCache.clear()
                offlineCache.invalidate("student:attendance:")
                Outcome.Success(Unit)
            }
            is Outcome.Failure -> r
        }

    /** Clears all cached student data — call on logout. */
    suspend fun clearCache() {
        subjectsCache.clear()
        sessionsCache.clear()
        materialsCache.clear()
        attendanceCache.clear()
    }
}
