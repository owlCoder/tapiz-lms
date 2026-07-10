package rs.tapizlabs.lms.core

import android.util.Base64
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive

/**
 * The few JWT claims feature gating needs, decoded locally from the access token
 * (no extra round-trip). Mirrors the web `usePlan()` inputs: the JWT `plan` is
 * the fallback effective plan, and `facultyId || universityId` is the precondition
 * for resolving a license snapshot at all.
 *
 * Decoding is best-effort: a malformed/absent token yields all-null claims, and
 * the caller treats that as "no institution binding, starter plan".
 */
data class JwtClaims(
    val plan: String?,
    val role: String?,
    val facultyId: Int?,
    val universityId: Int?,
    /** Plan/license expiry carried in the token (web's `user.planExpiresAt`). */
    val planExpiresAt: String?,
    /** Institution display names — same claims web's `AuthUser` reads, no extra network call. */
    val universityName: String?,
    val facultyName: String?,
) {
    /** Web parity: only bound, non-super-admin users get a license snapshot. */
    val canResolveLicense: Boolean
        get() = role != "super_admin" && (facultyId != null || universityId != null)

    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        val EMPTY = JwtClaims(
            plan = null, role = null, facultyId = null, universityId = null, planExpiresAt = null,
            universityName = null, facultyName = null,
        )

        fun decode(token: String?): JwtClaims {
            if (token.isNullOrBlank()) return EMPTY
            return try {
                val payload = token.split(".").getOrNull(1) ?: return EMPTY
                val decoded = Base64.decode(payload, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
                val obj = json.parseToJsonElement(decoded.decodeToString()) as? JsonObject ?: return EMPTY
                JwtClaims(
                    plan = obj["plan"]?.jsonPrimitive?.contentOrNull(),
                    role = obj["role"]?.jsonPrimitive?.contentOrNull(),
                    facultyId = obj["facultyId"]?.jsonPrimitive?.intOrNull,
                    universityId = obj["universityId"]?.jsonPrimitive?.intOrNull,
                    planExpiresAt = obj["planExpiresAt"]?.jsonPrimitive?.contentOrNull(),
                    universityName = obj["universityName"]?.jsonPrimitive?.contentOrNull(),
                    facultyName = obj["facultyName"]?.jsonPrimitive?.contentOrNull(),
                )
            } catch (_: Exception) {
                EMPTY
            }
        }

        private fun kotlinx.serialization.json.JsonPrimitive.contentOrNull(): String? =
            if (isString) content.takeIf { it.isNotBlank() } else content.takeIf { it != "null" }
    }
}
