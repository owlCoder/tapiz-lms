package rs.tapizlabs.lms.data.repository

/**
 * A repository (or any component) that holds per-session cached data which must be
 * dropped when the authenticated session ends. Implementers are collected into a
 * `Set<ClearableCache>` via Hilt multibinding ([CacheModule]) and cleared by
 * [SessionManager.clear] on logout — so adding a new cached repo only needs an
 * `@Binds @IntoSet` next to it, with no central list to remember to update.
 */
interface ClearableCache {
    suspend fun clearCache()
}
