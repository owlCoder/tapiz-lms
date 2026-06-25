package rs.tapizlms.app.data.repository

import kotlinx.serialization.builtins.ListSerializer
import retrofit2.HttpException
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.AssistantAttendanceRecord
import rs.tapizlms.app.data.model.AttendanceStats
import rs.tapizlms.app.data.model.BulkAttendanceResponse
import rs.tapizlms.app.data.model.GenerateSessionRequest
import rs.tapizlms.app.data.model.InvalidateSessionRequest
import rs.tapizlms.app.data.model.ManagedSession
import rs.tapizlms.app.data.model.ManualAttendanceRequest
import rs.tapizlms.app.data.model.ManualBulkAttendanceRequest
import rs.tapizlms.app.data.model.QrSession
import rs.tapizlms.app.data.remote.AssistantApi
import rs.tapizlms.sdk.generated.apis.SessionApi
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
            )
        }
            .also { if (it is Outcome.Success) invalidateSessions(subjectId) }

    suspend fun invalidateSession(subjectId: Int, sessionId: Int): Outcome<Unit> =
        apiCall { api.invalidateSession(InvalidateSessionRequest(sessionId)) }.toUnit()
            .also { if (it is Outcome.Success) invalidateSessions(subjectId) }

    // ── Manual attendance ───────────────────────────────────────────────────
    suspend fun attendanceBySession(sessionId: Int): Outcome<List<AssistantAttendanceRecord>> =
        sessionAttendanceCache.getOrLoad(sessionId) {
            offlineCache.getOrFetch("assistant:att:session:$sessionId", ListSerializer(AssistantAttendanceRecord.serializer())) {
                apiCall { api.attendanceBySession(sessionId) }
            }
        }

    suspend fun mark(subjectId: Int, sessionId: Int, studentId: Int): Outcome<Unit> =
        apiCall { api.markAttendance(ManualAttendanceRequest(subjectId, studentId, sessionId)) }.toUnit()
            .also { if (it is Outcome.Success) sessionAttendanceCache.invalidate(sessionId) }

    suspend fun markBulk(subjectId: Int, sessionId: Int, studentIds: List<Int>): Outcome<BulkAttendanceResponse> =
        apiCall { api.markAttendanceBulk(ManualBulkAttendanceRequest(subjectId, sessionId, studentIds)) }
            .also { if (it is Outcome.Success) sessionAttendanceCache.invalidate(sessionId) }

    suspend fun deleteAttendance(subjectId: Int, sessionId: Int, attendanceId: Int): Outcome<Unit> =
        apiCall { api.deleteAttendance(attendanceId, subjectId) }.toUnit()
            .also { if (it is Outcome.Success) sessionAttendanceCache.invalidate(sessionId) }

    // ── Analytics (gated) ─────────────────────────────────────────────────────
    suspend fun stats(subjectId: Int): Outcome<AttendanceStats> = apiCall { api.attendanceStats(subjectId) }

    private suspend fun invalidateSessions(subjectId: Int) {
        sessionsCache.invalidate(subjectId)
        offlineCache.invalidate("assistant:sessions:$subjectId")
    }

    override suspend fun clearCache() {
        sessionsCache.clear()
        sessionAttendanceCache.clear()
    }
}
