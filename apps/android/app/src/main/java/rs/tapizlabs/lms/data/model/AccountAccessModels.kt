package rs.tapizlabs.lms.data.model

import rs.tapizlms.sdk.generated.models.AuthListActiveSessions200ResponseInner
import rs.tapizlms.sdk.generated.models.AuthSignInHistory200ResponseInner

/** Display projections only. Credentials are never part of account activity. */
data class DeviceSession(
    val id: String, val clientName: String? = null, val createdAt: String = "",
    val lastSeenAt: String = "", val expiresAt: String = "", val isCurrent: Boolean = false,
)
data class SignInEvent(
    val id: Int, val device: String? = null, val ipPrefix: String? = null,
    val method: String = "", val isNewDevice: Boolean = false, val createdAt: String = "",
)
internal fun AuthListActiveSessions200ResponseInner.toDeviceSession() = DeviceSession(
    id.toString(), clientName, createdAt, lastSeenAt, expiresAt, isCurrent,
)
internal fun AuthSignInHistory200ResponseInner.toSignInEvent() = SignInEvent(
    id, device, ipPrefix, method, isNewDevice, createdAt,
)
