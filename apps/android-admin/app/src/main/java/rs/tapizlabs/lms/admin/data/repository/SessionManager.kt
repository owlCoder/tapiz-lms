package rs.tapizlabs.lms.admin.data.repository

import android.util.Base64
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import rs.tapizlabs.lms.admin.data.local.OfflineCache
import rs.tapizlabs.lms.admin.data.local.TokenStore
import rs.tapizlabs.lms.admin.data.remote.AdminAuthApi
import javax.inject.Inject
import javax.inject.Singleton

/** Owns cross-feature cleanup when the authenticated admin session ends. */
@Singleton
class SessionManager @Inject constructor(
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
    private val authApi: AdminAuthApi,
    private val json: Json,
    // Every cached repository enrolls itself via @IntoSet (see CacheModule), so a
    // new cached repo is cleared on logout without editing this class.
    private val clearableCaches: Set<@JvmSuppressWildcards ClearableCache>,
) {
    /**
     * Explicit sign-out: revokes this device's session family on the server so the refresh token
     * stops working too, then clears local state. The server call is best-effort; local state is
     * cleared even when offline.
     */
    suspend fun signOut() {
        sessionFamilyId(tokenStore.current())?.let { familyId ->
            runCatching { authApi.revokeSession(familyId) }
        }
        clear()
    }

    suspend fun clear() {
        clearableCaches.forEach { it.clearCache() }
        offlineCache.clear()
        tokenStore.clear()
    }

    /** Reads the `sessionFamilyId` claim from the access JWT payload (no verification needed here). */
    private fun sessionFamilyId(token: String?): String? = runCatching {
        val payload = token?.split(".")?.getOrNull(1) ?: return null
        val decoded = String(Base64.decode(payload, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP))
        json.parseToJsonElement(decoded).jsonObject["sessionFamilyId"]?.jsonPrimitive?.contentOrNull
    }.getOrNull()
}
