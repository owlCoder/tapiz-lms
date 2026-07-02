package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.data.local.OfflineCache
import rs.tapizlabs.lms.admin.data.local.TokenStore
import javax.inject.Inject
import javax.inject.Singleton

/** Owns cross-feature cleanup when the authenticated admin session ends. */
@Singleton
class SessionManager @Inject constructor(
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
    // Every cached repository enrolls itself via @IntoSet (see CacheModule), so a
    // new cached repo is cleared on logout without editing this class.
    private val clearableCaches: Set<@JvmSuppressWildcards ClearableCache>,
) {
    suspend fun clear() {
        clearableCaches.forEach { it.clearCache() }
        offlineCache.clear()
        tokenStore.clear()
    }
}
