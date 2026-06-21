package site.tapiz.student.data.repository

import site.tapiz.student.core.Outcome
import site.tapiz.student.core.TtlCache
import site.tapiz.student.core.apiCall
import site.tapiz.student.data.model.Notification
import site.tapiz.student.data.remote.TapizApi
import site.tapiz.student.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Notifications for the logged-in student. The list and the unread count are
 * cached briefly so the bell badge and the screen don't re-hit the API on every
 * resume; any mark-read mutation clears both so the badge updates immediately.
 */
@Singleton
class NotificationRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) {
    private val listCache = TtlCache<Int, List<Notification>>(ttlMillis = 30_000)
    private val unreadCache = TtlCache<String, Int>(ttlMillis = 30_000)

    /** First page of notifications (50). Pagination can be added when needed. */
    suspend fun notifications(): Outcome<List<Notification>> =
        listCache.getOrLoad(1) {
            offlineCache.getOrFetch("notifications:list", ListSerializer(Notification.serializer())) {
                apiCall { api.notifications(page = 1, limit = 50).data }
            }
        }

    suspend fun unreadCount(): Outcome<Int> =
        unreadCache.getOrLoad("unread") {
            offlineCache.getOrFetch("notifications:unread", Int.serializer()) {
                apiCall { api.unreadNotificationCount().count }
            }
        }

    suspend fun markAllRead(): Outcome<Unit> =
        when (val r = apiCall { api.markAllNotificationsRead() }) {
            is Outcome.Success -> { invalidate(); Outcome.Success(Unit) }
            is Outcome.Failure -> r
        }

    suspend fun markRead(id: Int): Outcome<Unit> =
        when (val r = apiCall { api.markNotificationRead(id) }) {
            is Outcome.Success -> { invalidate(); Outcome.Success(Unit) }
            is Outcome.Failure -> r
        }

    private suspend fun invalidate() {
        listCache.clear()
        unreadCache.clear()
        offlineCache.invalidate("notifications:")
    }

    /** Clears only memory so an explicit refresh can still fall back offline. */
    suspend fun clearCache() {
        listCache.clear()
        unreadCache.clear()
    }
}
