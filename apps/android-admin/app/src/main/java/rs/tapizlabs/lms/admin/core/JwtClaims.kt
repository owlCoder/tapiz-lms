package rs.tapizlabs.lms.admin.core

import android.util.Base64
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive

/**
 * The few JWT claims the admin app needs, decoded locally from the access
 * token (no extra round-trip). Decoding is best-effort: a malformed/absent
 * token yields all-null claims, and the caller treats that as "no claims".
 */
data class JwtClaims(
    val role: String?,
    val email: String?,
) {
    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        val EMPTY = JwtClaims(role = null, email = null)

        fun decode(token: String?): JwtClaims {
            if (token.isNullOrBlank()) return EMPTY
            return try {
                val payload = token.split(".").getOrNull(1) ?: return EMPTY
                val decoded = Base64.decode(payload, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
                val obj = json.parseToJsonElement(decoded.decodeToString()) as? JsonObject ?: return EMPTY
                JwtClaims(
                    role = obj["role"]?.jsonPrimitive?.contentOrNull(),
                    email = obj["email"]?.jsonPrimitive?.contentOrNull(),
                )
            } catch (_: Exception) {
                EMPTY
            }
        }

        private fun kotlinx.serialization.json.JsonPrimitive.contentOrNull(): String? =
            if (isString) content.takeIf { it.isNotBlank() } else content.takeIf { it != "null" }
    }
}
