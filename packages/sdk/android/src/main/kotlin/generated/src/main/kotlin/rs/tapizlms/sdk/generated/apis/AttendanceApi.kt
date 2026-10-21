package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AttendanceBySession200ResponseInner
import rs.tapizlms.sdk.generated.models.AttendanceManualBulkAdd201Response
import rs.tapizlms.sdk.generated.models.AttendanceManualBulkAddRequest
import rs.tapizlms.sdk.generated.models.AttendanceMy200Response
import rs.tapizlms.sdk.generated.models.AttendanceMyAll200Response
import rs.tapizlms.sdk.generated.models.AttendanceMyQrToken200Response
import rs.tapizlms.sdk.generated.models.AttendanceScan200Response
import rs.tapizlms.sdk.generated.models.AttendanceScanRequest
import rs.tapizlms.sdk.generated.models.AttendanceScanStudent200Response
import rs.tapizlms.sdk.generated.models.AttendanceScanStudentRequest
import rs.tapizlms.sdk.generated.models.AttendanceSessionRoster200ResponseInner
import rs.tapizlms.sdk.generated.models.AttendanceStats200Response
import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response

interface AttendanceApi {
    /**
     * GET attendance/by-session/{sessionId}
     *
     *
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param sessionId
     * @return [kotlin.collections.List<AttendanceBySession200ResponseInner>]
     */
    @GET("attendance/by-session/{sessionId}")
    suspend fun attendanceBySession(@Path("sessionId") sessionId: kotlin.Int): Response<kotlin.collections.List<AttendanceBySession200ResponseInner>>

    /**
     * DELETE attendance/{id}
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
     * @param id
     * @param subjectId
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("attendance/{id}")
    suspend fun attendanceDelete(@Path("id") id: kotlin.Int, @Query("subjectId") subjectId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * POST attendance/manual-bulk
     *
     *
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param attendanceManualBulkAddRequest
     * @return [AttendanceManualBulkAdd201Response]
     */
    @POST("attendance/manual-bulk")
    suspend fun attendanceManualBulkAdd(@Body attendanceManualBulkAddRequest: AttendanceManualBulkAddRequest): Response<AttendanceManualBulkAdd201Response>

    /**
     * GET attendance/my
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
     * @return [AttendanceMy200Response]
     */
    @GET("attendance/my")
    suspend fun attendanceMy(@Query("subjectId") subjectId: kotlin.Int): Response<AttendanceMy200Response>

    /**
     * GET attendance/my-all
     *
     *
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [AttendanceMyAll200Response]
     */
    @GET("attendance/my-all")
    suspend fun attendanceMyAll(): Response<AttendanceMyAll200Response>

    /**
     * GET attendance/my-qr-token
     *
     *
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [AttendanceMyQrToken200Response]
     */
    @GET("attendance/my-qr-token")
    suspend fun attendanceMyQrToken(): Response<AttendanceMyQrToken200Response>

    /**
     * POST attendance/scan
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
     * @param attendanceScanRequest
     * @return [AttendanceScan200Response]
     */
    @POST("attendance/scan")
    suspend fun attendanceScan(@Body attendanceScanRequest: AttendanceScanRequest): Response<AttendanceScan200Response>

    /**
     * POST attendance/scan-student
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
     *
     * @param attendanceScanStudentRequest
     * @return [AttendanceScanStudent200Response]
     */
    @POST("attendance/scan-student")
    suspend fun attendanceScanStudent(@Body attendanceScanStudentRequest: AttendanceScanStudentRequest): Response<AttendanceScanStudent200Response>

    /**
     * GET attendance/session-roster/{sessionId}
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
     * @param sessionId
     * @return [kotlin.collections.List<AttendanceSessionRoster200ResponseInner>]
     */
    @GET("attendance/session-roster/{sessionId}")
    suspend fun attendanceSessionRoster(@Path("sessionId") sessionId: kotlin.Int): Response<kotlin.collections.List<AttendanceSessionRoster200ResponseInner>>

    /**
     * GET attendance/stats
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
     * @return [AttendanceStats200Response]
     */
    @GET("attendance/stats")
    suspend fun attendanceStats(@Query("subjectId") subjectId: kotlin.Int): Response<AttendanceStats200Response>

}
