package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.ResourceBookingCreateRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingCreateResourceRequest
import rs.tapizlms.sdk.generated.models.ResourceBookingListForResource200ResponseInner
import rs.tapizlms.sdk.generated.models.ResourceBookingListResources200ResponseInner
import rs.tapizlms.sdk.generated.models.ResourceBookingUpdateResourceRequest

interface ResourceBookingApi {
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
     *
     * @param resourceBookingCreateRequest 
     * @return [ResourceBookingListForResource200ResponseInner]
     */
    @POST("resource-booking/bookings")
    suspend fun resourceBookingCreate(@Body resourceBookingCreateRequest: ResourceBookingCreateRequest): Response<ResourceBookingListForResource200ResponseInner>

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
     *
     * @param resourceBookingCreateResourceRequest 
     * @return [ResourceBookingListResources200ResponseInner]
     */
    @POST("resource-booking/resources")
    suspend fun resourceBookingCreateResource(@Body resourceBookingCreateResourceRequest: ResourceBookingCreateResourceRequest): Response<ResourceBookingListResources200ResponseInner>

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
     *
     * @param resourceId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("resource-booking/resources/{resourceId}")
    suspend fun resourceBookingDeleteResource(@Path("resourceId") resourceId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET resource-booking/bookable-resources
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<ResourceBookingListResources200ResponseInner>]
     */
    @GET("resource-booking/bookable-resources")
    suspend fun resourceBookingListBookable(): Response<kotlin.collections.List<ResourceBookingListResources200ResponseInner>>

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
     *
     * @param resourceId 
     * @return [kotlin.collections.List<ResourceBookingListForResource200ResponseInner>]
     */
    @GET("resource-booking/resources/{resourceId}/bookings")
    suspend fun resourceBookingListForResource(@Path("resourceId") resourceId: kotlin.Int): Response<kotlin.collections.List<ResourceBookingListForResource200ResponseInner>>

    /**
     * GET resource-booking/resources
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<ResourceBookingListResources200ResponseInner>]
     */
    @GET("resource-booking/resources")
    suspend fun resourceBookingListResources(): Response<kotlin.collections.List<ResourceBookingListResources200ResponseInner>>

    /**
     * GET resource-booking/my-bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<ResourceBookingListForResource200ResponseInner>]
     */
    @GET("resource-booking/my-bookings")
    suspend fun resourceBookingMyBookings(): Response<kotlin.collections.List<ResourceBookingListForResource200ResponseInner>>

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
     *
     * @param resourceId 
     * @param resourceBookingUpdateResourceRequest 
     * @return [ResourceBookingListResources200ResponseInner]
     */
    @PATCH("resource-booking/resources/{resourceId}")
    suspend fun resourceBookingUpdateResource(@Path("resourceId") resourceId: kotlin.Int, @Body resourceBookingUpdateResourceRequest: ResourceBookingUpdateResourceRequest): Response<ResourceBookingListResources200ResponseInner>

}
