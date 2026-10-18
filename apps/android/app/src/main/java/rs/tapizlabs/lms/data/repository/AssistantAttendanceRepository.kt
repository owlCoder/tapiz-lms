package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.AssistantAttendanceRecord
import rs.tapizlabs.lms.data.model.AttendanceStats
import rs.tapizlabs.lms.data.model.BulkAttendanceResponse
import rs.tapizlabs.lms.data.model.GenerateSessionRequest
import rs.tapizlabs.lms.data.model.InvalidateSessionRequest
import rs.tapizlabs.lms.data.model.ManagedSession
import rs.tapizlabs.lms.data.model.ManualAttendanceRequest
import rs.tapizlabs.lms.data.model.QrSession
import rs.tapizlabs.lms.data.model.SessionAttendanceCount
import rs.tapizlabs.lms.data.model.StudentAttendanceCount
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.data.model.SessionRosterEntry
import rs.tapizlabs.lms.data.model.StudentScanResult
import rs.tapizlabs.lms.data.model.SessionRef
import rs.tapizlabs.lms.data.remote.AssistantApi
import rs.tapizlms.sdk.generated.apis.AttendanceApi
import rs.tapizlms.sdk.generated.apis.SessionApi
import rs.tapizlms.sdk.generated.models.AttendanceBySession200ResponseInner
import rs.tapizlms.sdk.generated.models.AttendanceBySession200ResponseInnerStudent
import rs.tapizlms.sdk.generated.models.AttendanceManualBulkAddRequest
import rs.tapizlms.sdk.generated.models.AttendanceScanStudentRequest
import rs.tapizlms.sdk.generated.models.AttendanceStats200Response
import rs.tapizlms.sdk.generated.models.AttendanceStats200ResponsePerSessionInner
import rs.tapizlms.sdk.generated.models.AttendanceStats200ResponsePerStudentInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Assistant attendance + sessions/QR. QR generation/rotation and attendance
 * marking are live mutations (never cached); session/attendance lists are cached
 * briefly and invalidated by the matching mutation. Analytics stats are gated
 * ('analytics') — a 403 surfaces as a lock in the UI, not an error.
 */
@Singleton
class AssistantAttendanceRepository @Inject constructor(
    private val api: AssistantApi,
    private val sessionApi: SessionApi,
    private val attendanceApi: AttendanceApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val sessionsCache = TtlCache<Int, List<ManagedSession>>(ttlMillis = 60_000)
    private val sessionAttendanceCache = TtlCache<Int, List<AssistantAttendanceRecord>>(ttlMillis = 60_000)

    // ── Sessions + QR ─────────────────────────────────────────────────────────
    // sessions/activeSessions/rotateSession migrated to the generated SessionApi.
    // generateSession/invalidateSession stay on AssistantApi: their request bodies
    // (subjectId/sessionNumber/sessionId) are typed `z.union([number, numeric-string])`
    // in the Zod contract to preserve legacy behavior, which openapi-generator turns
    // into empty placeholder classes (SessionGenerateRequestSubjectId etc.) that always
    // serialize to `{}` — unusable until that schema/codegen gap is addressed.
    suspend fun sessions(subjectId: Int): Outcome<List<ManagedSession>> =
        sessionsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("assistant:sessions:$subjectId", ListSerializer(ManagedSession.serializer())) {
                apiCall {
                    val response = sessionApi.sessionList(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    val body = requireNotNull(response.body()) { "sessionList: successful response with null body" }
                    body.map {
                        ManagedSession(
                            id = it.id,
                            sessionNumber = it.sessionNumber,
                            sessionType = it.sessionType.value,
                            qrToken = it.qrToken,
                            qrExpiresAt = it.qrExpiresAt,
                            isActive = it.isActive,
                            createdAt = it.createdAt,
                        )
                    }
                }
            }
        }

    /** Active sessions carry the rendered QR; not cached (the QR rotates/expires). */
    suspend fun activeSessions(subjectId: Int): Outcome<List<QrSession>> =
        apiCall {
            val response = sessionApi.sessionActive(subjectId)
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "sessionActive: successful response with null body" }
            body.map {
                QrSession(
                    sessionId = it.sessionId,
                    sessionNumber = it.sessionNumber,
                    sessionType = it.sessionType.value,
                    qrDataUrl = it.qrDataUrl,
                    expiresAt = it.expiresAt,
                    expiresInSeconds = it.expiresInSeconds,
                    rotateIntervalSeconds = it.rotateIntervalSeconds,
                    assistantId = it.assistantId,
                    assistantName = it.assistantName,
                )
            }
        }

    suspend fun generateSession(subjectId: Int, sessionNumber: Int?, sessionType: String?): Outcome<QrSession> =
        apiCall { api.generateSession(GenerateSessionRequest(subjectId, sessionNumber, sessionType)) }
            .also { if (it is Outcome.Success) invalidateSessions(subjectId) }

    suspend fun rotateSession(subjectId: Int, sessionId: Int): Outcome<QrSession> =
        apiCall {
            val response = sessionApi.sessionRotate(sessionId)
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "sessionRotate: successful response with null body" }
            QrSession(
                sessionId = body.sessionId,
                sessionNumber = body.sessionNumber,
                sessionType = body.sessionType.value,
                qrDataUrl = body.qrDataUrl,
                expiresAt = body.expiresAt,
                expiresInSeconds = body.expiresInSeconds,
                rotateIntervalSeconds = body.rotateIntervalSeconds,
                assistantId = body.assistantId,
                assistantName = body.assistantName,
            )
        }
            .also { if (it is Outcome.Success) invalidateSessions(subjectId) }

    suspend fun invalidateSession(subjectId: Int, sessionId: Int): Outcome<Unit> =
        apiCall { api.invalidateSession(InvalidateSessionRequest(sessionId)) }.toUnit()
            .also { if (it is Outcome.Success) invalidateSessions(subjectId) }

    // ── Manual attendance ───────────────────────────────────────────────────
    // attendanceBySession/markAttendanceBulk/deleteAttendance/attendanceStats migrated to the
    // generated AttendanceApi. mark() (manual single) stays on AssistantApi: attendanceManualAdd
    // is excluded from Android codegen (see attendanceContracts.ts) — the `.loose()` response
    // fields plus a nested enum break the Kotlin generator.
    suspend fun attendanceBySession(sessionId: Int): Outcome<List<AssistantAttendanceRecord>> =
        sessionAttendanceCache.getOrLoad(sessionId) {
            offlineCache.getOrFetch("assistant:att:session:$sessionId", ListSerializer(AssistantAttendanceRecord.serializer())) {
                apiCall {
                    val response = attendanceApi.attendanceBySession(sessionId)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "attendanceBySession: successful response with null body" }
                        .map(::toAssistantAttendanceRecord)
                }
            }
        }

    /** Never cached/offline: the scanner must not label an old list as current. */
    suspend fun sessionRoster(sessionId: Int): Outcome<List<SessionRosterEntry>> = apiCall {
        val response = attendanceApi.attendanceSessionRoster(sessionId)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()).map { row -> SessionRosterEntry(
            student = StudentRef(id = row.student.id, firstName = row.student.firstName,
                lastName = row.student.lastName, indexNumber = row.student.indexNumber,
                enrollmentYear = row.student.enrollmentYear, smer = row.student.smer),
            recordedAt = row.recordedAt,
        ) }
    }

    suspend fun mark(subjectId: Int, sessionId: Int, studentId: Int): Outcome<Unit> =
        apiCall { api.markAttendance(ManualAttendanceRequest(subjectId, studentId, sessionId)) }.toUnit()
            .also { if (it is Outcome.Success) sessionAttendanceCache.invalidate(sessionId) }

    /**
     * Records attendance by scanning a student's personal "Moj QR" code (the raw QR
     * payload is the signed student token; the backend verifies it). Live mutation,
     * never cached; a success invalidates that session's attendance list.
     */
    suspend fun scanStudent(sessionId: Int, studentToken: String): Outcome<StudentScanResult> =
        apiCall {
            val response = attendanceApi.attendanceScanStudent(AttendanceScanStudentRequest(sessionId, studentToken))
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "attendanceScanStudent: successful response with null body" }
            StudentScanResult(
                studentId = body.student.id,
                firstName = body.student.firstName,
                lastName = body.student.lastName,
                sessionNumber = body.sessionNumber,
                recordedAt = body.recordedAt,
                message = body.message,
            )
        }
            .also {
                if (it is Outcome.Success) {
                    sessionAttendanceCache.invalidate(sessionId)
                    offlineCache.invalidate("assistant:att:session:$sessionId")
                }
            }

    suspend fun markBulk(subjectId: Int, sessionId: Int, studentIds: List<Int>): Outcome<BulkAttendanceResponse> =
        apiCall {
            val response = attendanceApi.attendanceManualBulkAdd(AttendanceManualBulkAddRequest(subjectId, sessionId, studentIds))
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "attendanceManualBulkAdd: successful response with null body" }
            BulkAttendanceResponse(added = body.added, duplicates = body.duplicates, message = body.message)
        }
            .also { if (it is Outcome.Success) sessionAttendanceCache.invalidate(sessionId) }

    suspend fun deleteAttendance(subjectId: Int, sessionId: Int, attendanceId: Int): Outcome<Unit> =
        apiCall {
            val response = attendanceApi.attendanceDelete(attendanceId, subjectId)
            if (!response.isSuccessful) throw HttpException(response)
        }.toUnit()
            .also { if (it is Outcome.Success) sessionAttendanceCache.invalidate(sessionId) }

    // ── Analytics (gated) ─────────────────────────────────────────────────────
    suspend fun stats(subjectId: Int): Outcome<AttendanceStats> =
        apiCall {
            val response = attendanceApi.attendanceStats(subjectId)
            if (!response.isSuccessful) throw HttpException(response)
            toAttendanceStats(requireNotNull(response.body()) { "attendanceStats: successful response with null body" })
        }

    private suspend fun invalidateSessions(subjectId: Int) {
        sessionsCache.invalidate(subjectId)
        offlineCache.invalidate("assistant:sessions:$subjectId")
    }

    override suspend fun clearCache() {
        sessionsCache.clear()
        sessionAttendanceCache.clear()
    }
}

private fun toAssistantAttendanceRecord(row: AttendanceBySession200ResponseInner): AssistantAttendanceRecord = AssistantAttendanceRecord(
    id = row.id,
    recordedAt = row.recordedAt,
    student = toStudentRef(row.student),
    session = SessionRef(
        id = row.session.id,
        sessionNumber = row.session.sessionNumber,
        sessionType = row.session.sessionType.value,
    ),
)

private fun toStudentRef(row: AttendanceBySession200ResponseInnerStudent): StudentRef = StudentRef(
    id = row.id,
    firstName = row.firstName,
    lastName = row.lastName,
    indexNumber = row.indexNumber,
    smer = row.smer,
    enrollmentYear = row.enrollmentYear,
    grupa = row.grupa,
)

private fun toAttendanceStats(row: AttendanceStats200Response): AttendanceStats = AttendanceStats(
    totalStudents = row.totalStudents,
    totalSessions = row.totalSessions,
    totalAttendances = row.totalAttendances,
    perSession = row.perSession.map(::toSessionAttendanceCount),
    perStudent = row.perStudent.map(::toStudentAttendanceCount),
)

private fun toSessionAttendanceCount(row: AttendanceStats200ResponsePerSessionInner): SessionAttendanceCount = SessionAttendanceCount(
    sessionId = row.sessionId,
    sessionNumber = row.sessionNumber,
    sessionType = row.sessionType,
    count = row.count,
)

private fun toStudentAttendanceCount(row: AttendanceStats200ResponsePerStudentInner): StudentAttendanceCount = StudentAttendanceCount(
    firstName = row.firstName,
    lastName = row.lastName,
    indexNumber = row.indexNumber,
    smer = row.smer,
    enrollmentYear = row.enrollmentYear,
    count = row.count,
)
