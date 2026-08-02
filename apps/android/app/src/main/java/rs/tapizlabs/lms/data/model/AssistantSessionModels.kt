package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * The result of generating/rotating a QR session — `POST /sessions/generate`,
 * `/sessions/rotate/:id`, and each entry of `GET /sessions/active`.
 *
 * Note: [qrDataUrl] is a ready-to-render `data:image/png;base64,…` PNG produced
 * server-side, so the app displays it directly (no client-side QR encoding).
 */
@Serializable
data class QrSession(
    val sessionId: Int,
    val sessionNumber: Int = 0,
    val sessionType: String = "",
    val qrDataUrl: String = "",
    val expiresAt: String? = null,
    val expiresInSeconds: Int = 0,
    val rotateIntervalSeconds: Int? = null,
    val assistantId: Int? = null,
    val assistantName: String? = null,
)

/**
 * A managed session in the full list — `GET /sessions?subjectId`. Carries the raw
 * token + activity flag; we only model what the management list shows. The nested
 * `subject`/`attendances` are intentionally omitted (not needed here).
 */
@Serializable
data class ManagedSession(
    val id: Int,
    val sessionNumber: Int = 0,
    val sessionType: String = "",
    val qrToken: String = "",
    val qrExpiresAt: String? = null,
    val isActive: Boolean = false,
    val createdAt: String? = null,
) {
    /**
     * Whether the session is genuinely live — flagged active *and* its QR window
     * hasn't elapsed. The backend leaves `isActive=true` until a session is
     * explicitly closed, so a session whose QR already expired still reports
     * active; the web treats those as inactive (QR not scannable), so we mirror
     * that here for the "Aktivne"/"Zatvorene" split to match the web.
     */
    val isLive: Boolean get() = isActive && rs.tapizlabs.lms.core.DateFormat.isFuture(qrExpiresAt)
}

@Serializable
data class GenerateSessionRequest(
    val subjectId: Int,
    val sessionNumber: Int? = null,
    val sessionType: String? = null,
)

@Serializable
data class InvalidateSessionRequest(val sessionId: Int)

/** The session types the LMS recognises (matches backend `SessionType`). */
val SESSION_TYPES = listOf(
    "Predavanja",
    "Računarske vežbe",
    "Auditorne vežbe",
    "Laboratorijske vežbe",
    "Konsultacije",
)
