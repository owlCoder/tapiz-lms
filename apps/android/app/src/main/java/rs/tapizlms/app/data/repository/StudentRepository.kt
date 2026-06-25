package rs.tapizlms.app.data.repository

import retrofit2.HttpException
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.Material
import rs.tapizlms.app.data.model.MyAttendanceResponse
import rs.tapizlms.app.data.model.ScanRequest
import rs.tapizlms.app.data.model.Session
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.remote.TapizApi
import rs.tapizlms.app.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlms.sdk.generated.apis.SessionApi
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
    private val sessionApi: SessionApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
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
        apiCall { api.selfEnroll(subjectId) }
            .onSuccess {
                // Enrolment changes both lists — drop them so the next read refetches.
                subjectsCache.invalidate("enrolled")
                subjectsCache.invalidate("browsable")
                offlineCache.invalidate("student:subjects:")
            }
            .toUnit()

    suspend fun sessions(subjectId: Int): Outcome<List<Session>> =
        sessionsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:sessions:$subjectId", ListSerializer(Session.serializer())) {
                apiCall {
                    val response = sessionApi.sessionStudent(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    val body = requireNotNull(response.body()) { "sessionStudent: successful response with null body" }
                    body.map { Session(id = it.id, sessionNumber = it.sessionNumber, sessionType = it.sessionType.value, createdAt = it.createdAt) }
                }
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
        apiCall { api.scanAttendance(ScanRequest(sessionId, token)) }
            .onSuccess {
                // A successful check-in changes attendance everywhere; clear it.
                attendanceCache.clear()
                offlineCache.invalidate("student:attendance:")
            }
            .toUnit()

    /** Clears all cached student data — call on logout. */
    override suspend fun clearCache() {
        subjectsCache.clear()
        sessionsCache.clear()
        materialsCache.clear()
        attendanceCache.clear()
    }
}
