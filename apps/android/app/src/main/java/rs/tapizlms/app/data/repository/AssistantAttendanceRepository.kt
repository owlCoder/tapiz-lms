package rs.tapizlms.app.data.repository

import kotlinx.serialization.builtins.ListSerializer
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
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val sessionsCache = TtlCache<Int, List<ManagedSession>>(ttlMillis = 60_000)
    private val sessionAttendanceCache = TtlCache<Int, List<AssistantAttendanceRecord>>(ttlMillis = 60_000)

    // ── Sessions + QR ─────────────────────────────────────────────────────────
    suspend fun sessions(subjectId: Int): Outcome<List<ManagedSession>> =
        sessionsCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("assistant:sessions:$subjectId", ListSerializer(ManagedSession.serializer())) {
                apiCall { api.sessions(subjectId) }
            }
        }

    /** Active sessions carry the rendered QR; not cached (the QR rotates/expires). */
    suspend fun activeSessions(subjectId: Int): Outcome<List<QrSession>> =
        apiCall { api.activeSessions(subjectId) }

    suspend fun generateSession(subjectId: Int, sessionNumber: Int?, sessionType: String?): Outcome<QrSession> =
        apiCall { api.generateSession(GenerateSessionRequest(subjectId, sessionNumber, sessionType)) }
            .also { if (it is Outcome.Success) invalidateSessions(subjectId) }

    suspend fun rotateSession(subjectId: Int, sessionId: Int): Outcome<QrSession> =
        apiCall { api.rotateSession(sessionId) }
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
