package rs.tapizlabs.lms.data.repository

import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.Notification
import rs.tapizlabs.lms.data.model.NotificationPage
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.local.OfflineCache
import kotlinx.serialization.builtins.serializer
import retrofit2.HttpException
import rs.tapizlms.sdk.generated.apis.NotificationsApi
import rs.tapizlms.sdk.generated.models.NotificationList200ResponseDataInner
import rs.tapizlms.sdk.generated.models.NotificationList200ResponseDataInnerSubject
import rs.tapizlabs.lms.data.model.NotificationPreference
import rs.tapizlms.sdk.generated.models.NotificationUpdatePreferencesRequest
import rs.tapizlms.sdk.generated.models.NotificationSetSnoozeRequest
import java.time.OffsetDateTime
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Notifications for the logged-in student. Unread count is cached briefly so the
 * bell badge doesn't re-hit the API on every resume; mark-read mutations clear it.
 * The list is always fetched live so [NotificationPage.hasMore] is accurate for
 * load-more pagination.
 */
@Singleton
class NotificationRepository @Inject constructor(
    private val api: NotificationsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val unreadCache = TtlCache<String, Int>(ttlMillis = 30_000)

    /** Fetch one page of notifications (live — not cached, so hasMore is accurate). */
    suspend fun notifications(page: Int = 1): Outcome<NotificationPage> =
        apiCall {
            val response = api.notificationList(page = page, limit = PAGE_SIZE)
            if (!response.isSuccessful) throw HttpException(response)
            val body = requireNotNull(response.body()) { "notificationList: null body" }
            NotificationPage(
                items = body.data.map(::toNotification),
                page = body.page,
                hasMore = body.page < body.totalPages,
            )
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

    suspend fun preferences(): Outcome<List<NotificationPreference>> = apiCall {
        val response = api.notificationGetPreferences()
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()).preferences.map { NotificationPreference(it.category.value, it.channel.value, it.enabled) }
    }
    suspend fun savePreferences(preferences: List<NotificationPreference>): Outcome<Unit> = apiCall {
        val wire = preferences.map {
            rs.tapizlms.sdk.generated.models.NotificationGetPreferences200ResponsePreferencesInner(
                rs.tapizlms.sdk.generated.models.NotificationGetPreferences200ResponsePreferencesInner.Category.valueOf(it.category),
                rs.tapizlms.sdk.generated.models.NotificationGetPreferences200ResponsePreferencesInner.Channel.valueOf(it.channel), it.enabled,
            )
        }
        val response = api.notificationUpdatePreferences(NotificationUpdatePreferencesRequest(wire))
        if (!response.isSuccessful) throw HttpException(response)
    }
    suspend fun snooze(): Outcome<String?> = apiCall {
        val response = api.notificationGetSnooze()
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()).snoozedUntil
    }
    suspend fun setSnooze(until: OffsetDateTime?): Outcome<Unit> = apiCall {
        val response = api.notificationSetSnooze(NotificationSetSnoozeRequest(until))
        if (!response.isSuccessful) throw HttpException(response)
    }

    private suspend fun invalidate() {
        unreadCache.clear()
        offlineCache.invalidate("notifications:")
    }

    override suspend fun clearCache() {
        unreadCache.clear()
    }

    companion object {
        private const val PAGE_SIZE = 30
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
    target = row.target?.let { rs.tapizlabs.lms.data.model.NotificationTarget(it.type.value, it.id) },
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
