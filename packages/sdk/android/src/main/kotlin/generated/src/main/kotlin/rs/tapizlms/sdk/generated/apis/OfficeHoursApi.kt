package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.OfficeHoursBookSlot201Response
import rs.tapizlms.sdk.generated.models.OfficeHoursBookSlotRequest
import rs.tapizlms.sdk.generated.models.OfficeHoursBySubject200ResponseInner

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
     * @return [OfficeHoursBookSlot201Response]
     */
    @POST("office-hours/slots/{slotId}/book")
    suspend fun officeHoursBookSlot(@Path("slotId") slotId: kotlin.Int, @Body officeHoursBookSlotRequest: OfficeHoursBookSlotRequest): Response<OfficeHoursBookSlot201Response>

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
     * @return [kotlin.collections.List<OfficeHoursBySubject200ResponseInner>]
     */
    @GET("office-hours/subject/{subjectId}")
    suspend fun officeHoursBySubject(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<OfficeHoursBySubject200ResponseInner>>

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
     * GET office-hours/my-bookings
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<OfficeHoursBookSlot201Response>]
     */
    @GET("office-hours/my-bookings")
    suspend fun officeHoursMyBookings(): Response<kotlin.collections.List<OfficeHoursBookSlot201Response>>

}
