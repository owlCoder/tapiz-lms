package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationGetPreferences200Response
import rs.tapizlms.sdk.generated.models.NotificationGetSnooze200Response
import rs.tapizlms.sdk.generated.models.NotificationList200Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.NotificationSetSnoozeRequest
import rs.tapizlms.sdk.generated.models.NotificationUnreadCount200Response
import rs.tapizlms.sdk.generated.models.NotificationUpdatePreferencesRequest

interface NotificationsApi {
    /**
     * GET notifications/preferences
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [NotificationGetPreferences200Response]
     */
    @GET("notifications/preferences")
    suspend fun notificationGetPreferences(): Response<NotificationGetPreferences200Response>

    /**
     * GET notifications/snooze
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [NotificationGetSnooze200Response]
     */
    @GET("notifications/snooze")
    suspend fun notificationGetSnooze(): Response<NotificationGetSnooze200Response>

    /**
     * GET notifications
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 10)
     * @return [NotificationList200Response]
     */
    @GET("notifications")
    suspend fun notificationList(@Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 10): Response<NotificationList200Response>

    /**
     * POST notifications/read-all
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [NotificationMarkAllRead200Response]
     */
    @POST("notifications/read-all")
    suspend fun notificationMarkAllRead(): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH notifications/{id}/read
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("notifications/{id}/read")
    suspend fun notificationMarkOneRead(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * PUT notifications/snooze
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param notificationSetSnoozeRequest 
     * @return [NotificationGetSnooze200Response]
     */
    @PUT("notifications/snooze")
    suspend fun notificationSetSnooze(@Body notificationSetSnoozeRequest: NotificationSetSnoozeRequest): Response<NotificationGetSnooze200Response>

    /**
     * GET notifications/unread-count
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [NotificationUnreadCount200Response]
     */
    @GET("notifications/unread-count")
    suspend fun notificationUnreadCount(): Response<NotificationUnreadCount200Response>

    /**
     * PUT notifications/preferences
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param notificationUpdatePreferencesRequest 
     * @return [NotificationGetPreferences200Response]
     */
    @PUT("notifications/preferences")
    suspend fun notificationUpdatePreferences(@Body notificationUpdatePreferencesRequest: NotificationUpdatePreferencesRequest): Response<NotificationGetPreferences200Response>

}
