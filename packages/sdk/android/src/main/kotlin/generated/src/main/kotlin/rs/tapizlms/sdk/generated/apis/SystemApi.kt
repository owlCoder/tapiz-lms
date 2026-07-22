package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.MaintenanceCancelSchedule200Response
import rs.tapizlms.sdk.generated.models.MaintenanceSchedule201Response
import rs.tapizlms.sdk.generated.models.MaintenanceScheduleRequest
import rs.tapizlms.sdk.generated.models.MaintenanceStartRequest
import rs.tapizlms.sdk.generated.models.MaintenanceStatus200Response
import rs.tapizlms.sdk.generated.models.MaintenanceStop200Response

interface SystemApi {
    /**
     * POST maintenance/schedule/cancel
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [MaintenanceCancelSchedule200Response]
     */
    @POST("maintenance/schedule/cancel")
    suspend fun maintenanceCancelSchedule(): Response<MaintenanceCancelSchedule200Response>

    /**
     * POST maintenance/schedule
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param maintenanceScheduleRequest 
     * @return [MaintenanceSchedule201Response]
     */
    @POST("maintenance/schedule")
    suspend fun maintenanceSchedule(@Body maintenanceScheduleRequest: MaintenanceScheduleRequest): Response<MaintenanceSchedule201Response>

    /**
     * POST maintenance/start
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param maintenanceStartRequest 
     * @return [MaintenanceStatus200Response]
     */
    @POST("maintenance/start")
    suspend fun maintenanceStart(@Body maintenanceStartRequest: MaintenanceStartRequest): Response<MaintenanceStatus200Response>

    /**
     * GET maintenance/status
     * 
     * 
     * Responses:
     *  - 200: Success
     *
     * @return [MaintenanceStatus200Response]
     */
    @GET("maintenance/status")
    suspend fun maintenanceStatus(): Response<MaintenanceStatus200Response>

    /**
     * POST maintenance/stop
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [MaintenanceStop200Response]
     */
    @POST("maintenance/stop")
    suspend fun maintenanceStop(): Response<MaintenanceStop200Response>

}
