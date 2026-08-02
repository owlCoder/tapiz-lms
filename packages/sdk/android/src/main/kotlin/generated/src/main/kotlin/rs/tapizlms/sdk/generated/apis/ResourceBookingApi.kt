package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.ResourceBookingAddRoomEquipmentRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingApproveRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingCreateRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingCreateResourceRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingCreateRoomRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingListForRoom200ResponseInner
import rs.tapizlms.sdk.generated.models.ResourceBookingListResources200ResponseInner
import rs.tapizlms.sdk.generated.models.ResourceBookingListRoomEquipment200ResponseInner
import rs.tapizlms.sdk.generated.models.ResourceBookingListRooms200ResponseInner
import rs.tapizlms.sdk.generated.models.ResourceBookingRequestRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingUpdateResourceRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingUpdateRoomRequest

interface ResourceBookingApi {
    /**
     * POST resource-booking/rooms/{roomId}/equipment
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @param resourceBookingAddRoomEquipmentRequest 
     * @return [ResourceBookingListRoomEquipment200ResponseInner]
     */
    @POST("resource-booking/rooms/{roomId}/equipment")
    suspend fun resourceBookingAddRoomEquipment(@Path("roomId") roomId: kotlin.Int, @Body resourceBookingAddRoomEquipmentRequest: ResourceBookingAddRoomEquipmentRequest): Response<ResourceBookingListRoomEquipment200ResponseInner>

    /**
     * POST resource-booking/bookings/{bookingId}/approve
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param bookingId 
     * @param resourceBookingApproveRequest 
     * @return [ResourceBookingListForRoom200ResponseInner]
     */
    @POST("resource-booking/bookings/{bookingId}/approve")
    suspend fun resourceBookingApprove(@Path("bookingId") bookingId: kotlin.Int, @Body resourceBookingApproveRequest: ResourceBookingApproveRequest): Response<ResourceBookingListForRoom200ResponseInner>

    /**
     * DELETE resource-booking/bookings/{bookingId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param bookingId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("resource-booking/bookings/{bookingId}")
    suspend fun resourceBookingCancel(@Path("bookingId") bookingId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * POST resource-booking/bookings
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceBookingCreateRequest 
     * @return [ResourceBookingListForRoom200ResponseInner]
     */
    @POST("resource-booking/bookings")
    suspend fun resourceBookingCreate(@Body resourceBookingCreateRequest: ResourceBookingCreateRequest): Response<ResourceBookingListForRoom200ResponseInner>

    /**
     * POST resource-booking/resources
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceBookingCreateResourceRequest 
     * @return [ResourceBookingListResources200ResponseInner]
     */
    @POST("resource-booking/resources")
    suspend fun resourceBookingCreateResource(@Body resourceBookingCreateResourceRequest: ResourceBookingCreateResourceRequest): Response<ResourceBookingListResources200ResponseInner>

    /**
     * POST resource-booking/rooms
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceBookingCreateRoomRequest 
     * @return [ResourceBookingListRooms200ResponseInner]
     */
    @POST("resource-booking/rooms")
    suspend fun resourceBookingCreateRoom(@Body resourceBookingCreateRoomRequest: ResourceBookingCreateRoomRequest): Response<ResourceBookingListRooms200ResponseInner>

    /**
     * DELETE resource-booking/resources/{resourceId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("resource-booking/resources/{resourceId}")
    suspend fun resourceBookingDeleteResource(@Path("resourceId") resourceId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE resource-booking/rooms/{roomId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("resource-booking/rooms/{roomId}")
    suspend fun resourceBookingDeleteRoom(@Path("roomId") roomId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET resource-booking/bookable-rooms/{roomId}/equipment
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @return [kotlin.collections.List<ResourceBookingListRoomEquipment200ResponseInner>]
     */
    @GET("resource-booking/bookable-rooms/{roomId}/equipment")
    suspend fun resourceBookingGetRoomEquipmentForBooking(@Path("roomId") roomId: kotlin.Int): Response<kotlin.collections.List<ResourceBookingListRoomEquipment200ResponseInner>>

    /**
     * GET resource-booking/bookable-resources
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<ResourceBookingListResources200ResponseInner>]
     */
    @GET("resource-booking/bookable-resources")
    suspend fun resourceBookingListBookable(): Response<kotlin.collections.List<ResourceBookingListResources200ResponseInner>>

    /**
     * GET resource-booking/bookable-rooms
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<ResourceBookingListRooms200ResponseInner>]
     */
    @GET("resource-booking/bookable-rooms")
    suspend fun resourceBookingListBookableRooms(): Response<kotlin.collections.List<ResourceBookingListRooms200ResponseInner>>

    /**
     * GET resource-booking/resources/{resourceId}/bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceId 
     * @return [kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>]
     */
    @GET("resource-booking/resources/{resourceId}/bookings")
    suspend fun resourceBookingListForResource(@Path("resourceId") resourceId: kotlin.Int): Response<kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>>

    /**
     * GET resource-booking/resources/{resourceId}/bookings/day
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceId 
     * @param date 
     * @param tzOffsetMinutes  (optional, default to 0)
     * @return [kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>]
     */
    @GET("resource-booking/resources/{resourceId}/bookings/day")
    suspend fun resourceBookingListForResourceOnDate(@Path("resourceId") resourceId: kotlin.Int, @Query("date") date: kotlin.String, @Query("tzOffsetMinutes") tzOffsetMinutes: kotlin.Int? = 0): Response<kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>>

    /**
     * GET resource-booking/rooms/{roomId}/bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @return [kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>]
     */
    @GET("resource-booking/rooms/{roomId}/bookings")
    suspend fun resourceBookingListForRoom(@Path("roomId") roomId: kotlin.Int): Response<kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>>

    /**
     * GET resource-booking/rooms/{roomId}/bookings/day
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @param date 
     * @param tzOffsetMinutes  (optional, default to 0)
     * @return [kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>]
     */
    @GET("resource-booking/rooms/{roomId}/bookings/day")
    suspend fun resourceBookingListForRoomOnDate(@Path("roomId") roomId: kotlin.Int, @Query("date") date: kotlin.String, @Query("tzOffsetMinutes") tzOffsetMinutes: kotlin.Int? = 0): Response<kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>>

    /**
     * GET resource-booking/pending-bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>]
     */
    @GET("resource-booking/pending-bookings")
    suspend fun resourceBookingListPending(): Response<kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>>

    /**
     * GET resource-booking/resources
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<ResourceBookingListResources200ResponseInner>]
     */
    @GET("resource-booking/resources")
    suspend fun resourceBookingListResources(): Response<kotlin.collections.List<ResourceBookingListResources200ResponseInner>>

    /**
     * GET resource-booking/rooms/{roomId}/equipment
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @return [kotlin.collections.List<ResourceBookingListRoomEquipment200ResponseInner>]
     */
    @GET("resource-booking/rooms/{roomId}/equipment")
    suspend fun resourceBookingListRoomEquipment(@Path("roomId") roomId: kotlin.Int): Response<kotlin.collections.List<ResourceBookingListRoomEquipment200ResponseInner>>

    /**
     * GET resource-booking/rooms
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<ResourceBookingListRooms200ResponseInner>]
     */
    @GET("resource-booking/rooms")
    suspend fun resourceBookingListRooms(): Response<kotlin.collections.List<ResourceBookingListRooms200ResponseInner>>

    /**
     * GET resource-booking/my-bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>]
     */
    @GET("resource-booking/my-bookings")
    suspend fun resourceBookingMyBookings(): Response<kotlin.collections.List<ResourceBookingListForRoom200ResponseInner>>

    /**
     * POST resource-booking/bookings/{bookingId}/reject
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param bookingId 
     * @return [ResourceBookingListForRoom200ResponseInner]
     */
    @POST("resource-booking/bookings/{bookingId}/reject")
    suspend fun resourceBookingReject(@Path("bookingId") bookingId: kotlin.Int): Response<ResourceBookingListForRoom200ResponseInner>

    /**
     * DELETE resource-booking/rooms/{roomId}/equipment/{equipmentId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @param equipmentId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("resource-booking/rooms/{roomId}/equipment/{equipmentId}")
    suspend fun resourceBookingRemoveRoomEquipment(@Path("roomId") roomId: kotlin.Int, @Path("equipmentId") equipmentId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * POST resource-booking/booking-requests
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceBookingRequestRequest 
     * @return [ResourceBookingListForRoom200ResponseInner]
     */
    @POST("resource-booking/booking-requests")
    suspend fun resourceBookingRequest(@Body resourceBookingRequestRequest: ResourceBookingRequestRequest): Response<ResourceBookingListForRoom200ResponseInner>

    /**
     * PATCH resource-booking/resources/{resourceId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param resourceId 
     * @param resourceBookingUpdateResourceRequest 
     * @return [ResourceBookingListResources200ResponseInner]
     */
    @PATCH("resource-booking/resources/{resourceId}")
    suspend fun resourceBookingUpdateResource(@Path("resourceId") resourceId: kotlin.Int, @Body resourceBookingUpdateResourceRequest: ResourceBookingUpdateResourceRequest): Response<ResourceBookingListResources200ResponseInner>

    /**
     * PATCH resource-booking/rooms/{roomId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @param resourceBookingUpdateRoomRequest 
     * @return [ResourceBookingListRooms200ResponseInner]
     */
    @PATCH("resource-booking/rooms/{roomId}")
    suspend fun resourceBookingUpdateRoom(@Path("roomId") roomId: kotlin.Int, @Body resourceBookingUpdateRoomRequest: ResourceBookingUpdateRoomRequest): Response<ResourceBookingListRooms200ResponseInner>

    /**
     * PATCH resource-booking/rooms/{roomId}/equipment/{equipmentId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @param equipmentId 
     * @param resourceBookingAddRoomEquipmentRequest 
     * @return [ResourceBookingListRoomEquipment200ResponseInner]
     */
    @PATCH("resource-booking/rooms/{roomId}/equipment/{equipmentId}")
    suspend fun resourceBookingUpdateRoomEquipment(@Path("roomId") roomId: kotlin.Int, @Path("equipmentId") equipmentId: kotlin.Int, @Body resourceBookingAddRoomEquipmentRequest: ResourceBookingAddRoomEquipmentRequest): Response<ResourceBookingListRoomEquipment200ResponseInner>

}
