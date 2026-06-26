package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.OfficeHoursBookSlotRequest
import rs.tapizlms.sdk.generated.models.OfficeHoursCreateSlotRequest
import rs.tapizlms.sdk.generated.models.OfficeHoursListSlots200ResponseInner
import rs.tapizlms.sdk.generated.models.OfficeHoursSlotBookings200ResponseInner

interface OfficeHoursApi {
    /**
     * POST office-hours/slots/{slotId}/book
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
     * @param slotId 
     * @param officeHoursBookSlotRequest 
     * @return [OfficeHoursSlotBookings200ResponseInner]
     */
    @POST("office-hours/slots/{slotId}/book")
    suspend fun officeHoursBookSlot(@Path("slotId") slotId: kotlin.Int, @Body officeHoursBookSlotRequest: OfficeHoursBookSlotRequest): Response<OfficeHoursSlotBookings200ResponseInner>

    /**
     * GET office-hours/subject/{subjectId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param subjectId 
     * @return [kotlin.collections.List<OfficeHoursListSlots200ResponseInner>]
     */
    @GET("office-hours/subject/{subjectId}")
    suspend fun officeHoursBySubject(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<OfficeHoursListSlots200ResponseInner>>

    /**
     * DELETE office-hours/slots/{slotId}/book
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
     * @param slotId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("office-hours/slots/{slotId}/book")
    suspend fun officeHoursCancelBooking(@Path("slotId") slotId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * POST office-hours/slots
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param officeHoursCreateSlotRequest 
     * @return [OfficeHoursListSlots200ResponseInner]
     */
    @POST("office-hours/slots")
    suspend fun officeHoursCreateSlot(@Body officeHoursCreateSlotRequest: OfficeHoursCreateSlotRequest): Response<OfficeHoursListSlots200ResponseInner>

    /**
     * DELETE office-hours/slots/{slotId}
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
     * @param slotId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("office-hours/slots/{slotId}")
    suspend fun officeHoursDeleteSlot(@Path("slotId") slotId: kotlin.Int): Response<NotificationMarkAllRead200Response>


    /**
    * enum for parameter upcoming
    */
    @Serializable
    enum class UpcomingOfficeHoursListSlots(val value: kotlin.String) {
        @SerialName(value = "true") `true`("true"),
        @SerialName(value = "false") `false`("false")
    }

    /**
     * GET office-hours/slots
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param upcoming  (optional, default to Upcoming.`true`)
     * @return [kotlin.collections.List<OfficeHoursListSlots200ResponseInner>]
     */
    @GET("office-hours/slots")
    suspend fun officeHoursListSlots(@Query("upcoming") upcoming: UpcomingOfficeHoursListSlots? = UpcomingOfficeHoursListSlots.`true`): Response<kotlin.collections.List<OfficeHoursListSlots200ResponseInner>>

    /**
     * GET office-hours/my-bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<OfficeHoursSlotBookings200ResponseInner>]
     */
    @GET("office-hours/my-bookings")
    suspend fun officeHoursMyBookings(): Response<kotlin.collections.List<OfficeHoursSlotBookings200ResponseInner>>

    /**
     * GET office-hours/slots/{slotId}/bookings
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
     * @param slotId 
     * @return [kotlin.collections.List<OfficeHoursSlotBookings200ResponseInner>]
     */
    @GET("office-hours/slots/{slotId}/bookings")
    suspend fun officeHoursSlotBookings(@Path("slotId") slotId: kotlin.Int): Response<kotlin.collections.List<OfficeHoursSlotBookings200ResponseInner>>

    /**
     * PATCH office-hours/slots/{slotId}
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
     * @param slotId 
     * @param officeHoursCreateSlotRequest 
     * @return [OfficeHoursListSlots200ResponseInner]
     */
    @PATCH("office-hours/slots/{slotId}")
    suspend fun officeHoursUpdateSlot(@Path("slotId") slotId: kotlin.Int, @Body officeHoursCreateSlotRequest: OfficeHoursCreateSlotRequest): Response<OfficeHoursListSlots200ResponseInner>

}
