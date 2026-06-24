package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.model.Notification
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.local.OfflineCache
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.serializer
import retrofit2.HttpException
import rs.tapizlms.sdk.generated.apis.NotificationsApi
import rs.tapizlms.sdk.generated.models.NotificationList200ResponseDataInner
import rs.tapizlms.sdk.generated.models.NotificationList200ResponseDataInnerSubject
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Notifications for the logged-in student. The list and the unread count are
 * cached briefly so the bell badge and the screen don't re-hit the API on every
 * resume; any mark-read mutation clears both so the badge updates immediately.
 *
 * Uses the generated `NotificationsApi` (RouteContract Phase 2, see
 * `apps/api/MIGRATIONPLAN.md`) instead of the hand-written `TapizApi` methods. The generated wire
 * DTOs are strict (all non-optional fields required); they're mapped onto the app's existing
 * tolerant [Notification]/[Subject] models so UI/domain code and the offline cache shape are
 * unchanged.
 */
@Singleton
class NotificationRepository @Inject constructor(
    private val api: NotificationsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val listCache = TtlCache<Int, List<Notification>>(ttlMillis = 30_000)
    private val unreadCache = TtlCache<String, Int>(ttlMillis = 30_000)

    /** First page of notifications (50). Pagination can be added when needed. */
    suspend fun notifications(): Outcome<List<Notification>> =
        listCache.getOrLoad(1) {
            offlineCache.getOrFetch("notifications:list", ListSerializer(Notification.serializer())) {
                apiCall {
                    // Generated client methods return `Response<T>` (unlike `TapizApi`, which
                    // returns `T` directly and lets Retrofit throw `HttpException` itself) — a
                    // non-2xx must be raised explicitly so `apiCall` can still map it to a
                    // friendly `Outcome.Failure` instead of silently becoming an empty list.
                    val response = api.notificationList(page = 1, limit = 50)
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "notificationList: successful response with null body" }
                        .data.map(::toNotification)
                }
            }
        }

    suspend fun unreadCount(): Outcome<Int> =
        unreadCache.getOrLoad("unread") {
            offlineCache.getOrFetch("notifications:unread", Int.serializer()) {
                apiCall {
                    val response = api.notificationUnreadCount()
                    if (!response.isSuccessful) throw HttpException(response)
                    requireNotNull(response.body()) { "notificationUnreadCount: successful response with null body" }
                        .count
                }
            }
        }

    suspend fun markAllRead(): Outcome<Unit> =
        apiCall {
            val response = api.notificationMarkAllRead()
            if (!response.isSuccessful) throw HttpException(response)
        }.onSuccess { invalidate() }.toUnit()

    suspend fun markRead(id: Int): Outcome<Unit> =
        apiCall {
            val response = api.notificationMarkOneRead(id)
            if (!response.isSuccessful) throw HttpException(response)
        }.onSuccess { invalidate() }.toUnit()

    private suspend fun invalidate() {
        listCache.clear()
        unreadCache.clear()
        offlineCache.invalidate("notifications:")
    }

    /** Clears only memory so an explicit refresh can still fall back offline. */
    override suspend fun clearCache() {
        listCache.clear()
        unreadCache.clear()
    }
}

private fun toNotification(row: NotificationList200ResponseDataInner): Notification = Notification(
    id = row.id,
    type = row.type.value,
    message = row.message,
    isRead = row.isRead,
    subject = row.subject?.let(::toSubject),
    assistantId = row.assistantId,
    targetStudentId = row.targetStudentId,
    createdAt = row.createdAt,
)

private fun toSubject(row: NotificationList200ResponseDataInnerSubject): Subject = Subject(
    id = row.id,
    name = row.name,
    code = row.code,
    academicYear = row.academicYear,
    smer = row.smer,
    isActive = row.isActive,
    allowSelfEnrollment = row.allowSelfEnrollment,
    absenceThreshold = row.absenceThreshold,
    sessionTypeLimits = row.sessionTypeLimits,
)
