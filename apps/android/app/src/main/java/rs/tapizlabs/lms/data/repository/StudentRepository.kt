package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.AttendanceRecord
import rs.tapizlabs.lms.data.model.Material
import rs.tapizlabs.lms.data.model.MyAttendanceResponse
import rs.tapizlabs.lms.data.model.Session
import rs.tapizlabs.lms.data.model.SessionRef
import rs.tapizlabs.lms.data.model.StudentQrToken
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlabs.lms.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import rs.tapizlabs.lms.data.model.MaterialAttachment
import rs.tapizlms.sdk.generated.apis.AttendanceApi
import rs.tapizlms.sdk.generated.apis.MaterialsApi
import rs.tapizlms.sdk.generated.apis.SessionApi
import rs.tapizlms.sdk.generated.apis.SubjectsApi
import rs.tapizlms.sdk.generated.models.AttendanceMy200ResponseAttendancesInner
import rs.tapizlms.sdk.generated.models.AttendanceScanRequest
import rs.tapizlms.sdk.generated.models.MaterialGetBySubjectGrouped200ResponseInner
import rs.tapizlms.sdk.generated.models.MaterialGetBySubjectGrouped200ResponseInnerAttachmentsInner
import rs.tapizlms.sdk.generated.models.SubjectGetMy200ResponseInner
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
    private val materialsApi: MaterialsApi,
    private val subjectsApi: SubjectsApi,
    private val attendanceApi: AttendanceApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val subjectsCache = TtlCache<String, List<Subject>>(ttlMillis = 60_000)
    private val sessionsCache = TtlCache<Int, List<Session>>(ttlMillis = 60_000)
    private val materialsCache = TtlCache<Int, List<Material>>(ttlMillis = 60_000)
    private val attendanceCache = TtlCache<Int, MyAttendanceResponse>(ttlMillis = 30_000)

    // Uses the generated `SubjectsApi` instead of the hand-written `TapizApi.enrolledSubjects()`/
    // `browsableSubjects()`. The generated wire DTO is strict; mapped onto the app's existing
    // tolerant [Subject] model so UI/domain code and the offline cache shape are unchanged.
    suspend fun enrolledSubjects(): Outcome<List<Subject>> =
        subjectsCache.getOrLoad("enrolled") {
            offlineCache.getOrFetch("student:subjects:enrolled", ListSerializer(Subject.serializer())) {
                apiCall {
                    val response = subjectsApi.subjectGetEnrolled()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "subjectGetEnrolled: successful response with null body" }
                        .map(::toSubject)
                }
            }
        }

    suspend fun browsableSubjects(): Outcome<List<Subject>> =
        subjectsCache.getOrLoad("browsable") {
            offlineCache.getOrFetch("student:subjects:browsable", ListSerializer(Subject.serializer())) {
                apiCall {
                    val response = subjectsApi.subjectGetBrowsable()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "subjectGetBrowsable: successful response with null body" }
                        .map(::toSubject)
                }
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
        apiCall {
            val response = subjectsApi.subjectSelfEnroll(subjectId)
            if (!response.isSuccessful) throw HttpException(response)
        }
            .onSuccess {
                // Enrolment changes both lists — drop them so the next read refetches.
                subjectsCache.invalidate("enrolled")
                subjectsCache.invalidate("browsable")
                offlineCache.invalidate("student:subjects:")
            }
            .toUnit()

    suspend fun invalidateMaterials(subjectId: Int) {
        materialsCache.invalidate(subjectId)
        offlineCache.invalidate("student:materials:$subjectId")
    }

    suspend fun sessions(subjectId: Int): Outcome<List<Session>> =
        sessionsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:sessions:$subjectId", ListSerializer(Session.serializer())) {
                apiCall {
                    val response = sessionApi.sessionStudent(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    val body = requireNotNull(response.body()) { "sessionStudent: successful response with null body" }
                    body.map {
                        Session(
                            id = it.id,
                            sessionNumber = it.sessionNumber,
                            sessionType = it.sessionType.value,
                            createdAt = it.createdAt,
                            isActive = it.isActive,
                        )
                    }
                }
            }
        }

    // Uses the generated `MaterialsApi` (RouteContract Phase 18 — see
    // `apps/api/MIGRATIONPLAN.md`) instead of the hand-written `TapizApi.materials()`. The
    // generated wire DTO is strict; it's mapped onto the app's existing tolerant [Material]
    // model so UI/domain code and the offline cache shape are unchanged.
    suspend fun materials(subjectId: Int): Outcome<List<Material>> =
        materialsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:materials:$subjectId", ListSerializer(Material.serializer())) {
                apiCall {
                    val response = materialsApi.materialGetBySubjectGrouped(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "materialGetBySubjectGrouped: successful response with null body" }
                        .map(::toMaterial)
                }
            }
        }

    /** Streams an attachment's bytes (not cached — large + one-shot). */
    suspend fun downloadAttachment(attachmentId: Int): Outcome<okhttp3.ResponseBody> =
        apiCall { api.downloadAttachment(attachmentId) }

    // Uses the generated `AttendanceApi` instead of the hand-written `TapizApi.myAttendance()`/
    // `scanAttendance()`. The generated wire DTOs are strict; mapped onto the app's existing
    // tolerant [MyAttendanceResponse] model so UI/domain code and the offline cache shape are
    // unchanged.
    suspend fun attendance(subjectId: Int): Outcome<MyAttendanceResponse> =
        attendanceCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("student:attendance:$subjectId", MyAttendanceResponse.serializer()) {
                apiCall {
                    val response = attendanceApi.attendanceMy(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    val body = requireNotNull(response.body()) { "attendanceMy: successful response with null body" }
                    MyAttendanceResponse(
                        attendances = body.attendances.map(::toAttendanceRecord),
                        totalSessions = body.totalSessions,
                    )
                }
            }
        }

    /**
     * Fresh short-lived identity token for the personal "Moj QR" code. Never
     * cached — the whole point is that it rotates; the sheet refreshes it itself.
     */
    suspend fun myQrToken(): Outcome<StudentQrToken> =
        apiCall {
            val response = attendanceApi.attendanceMyQrToken()
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "attendanceMyQrToken: successful response with null body" }
            StudentQrToken(token = body.token, expiresIn = body.expiresIn)
        }

    suspend fun scan(sessionId: Int, token: String): Outcome<Unit> =
        apiCall {
            val response = attendanceApi.attendanceScan(AttendanceScanRequest(sessionId, token))
            if (!response.isSuccessful) throw HttpException(response)
        }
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

private fun toAttendanceRecord(row: AttendanceMy200ResponseAttendancesInner): AttendanceRecord = AttendanceRecord(
    recordedAt = row.recordedAt,
    session = SessionRef(id = row.session.id, sessionNumber = row.session.sessionNumber, sessionType = row.session.sessionType.value),
)

private fun toMaterial(row: MaterialGetBySubjectGrouped200ResponseInner): Material = Material(
    id = row.id,
    title = row.title,
    description = row.description,
    category = row.folder,
    folder = row.folder,
    isPublished = row.isPublished,
    isVisible = row.isPublished,
    createdAt = row.createdAt,
    attachments = row.attachments.map(::toMaterialAttachment),
)

private fun toMaterialAttachment(row: MaterialGetBySubjectGrouped200ResponseInnerAttachmentsInner): MaterialAttachment = MaterialAttachment(
    id = row.id,
    fileName = row.fileName,
    mimeType = row.mimeType,
    sizeBytes = row.propertySize.toLong(),
)
