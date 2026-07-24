package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.TimetableApproveChangeRequestRequest
import rs.tapizlms.sdk.generated.models.TimetableCreateEntryRequest
import rs.tapizlms.sdk.generated.models.TimetableGenerateVersionRequest
import rs.tapizlms.sdk.generated.models.TimetableGetVersionHistory200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner
import rs.tapizlms.sdk.generated.models.TimetableListVersions200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableMyTimetable200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableSubmitChangeRequest201Response
import rs.tapizlms.sdk.generated.models.TimetableSubmitChangeRequestRequest
import rs.tapizlms.sdk.generated.models.TimetableUpdateEntryRequest

interface TimetableApi {
    /**
     * POST timetable/change-requests/{requestId}/approve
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
     * @param requestId 
     * @param timetableApproveChangeRequestRequest 
     * @return [TimetableSubmitChangeRequest201Response]
     */
    @POST("timetable/change-requests/{requestId}/approve")
    suspend fun timetableApproveChangeRequest(@Path("requestId") requestId: kotlin.Int, @Body timetableApproveChangeRequestRequest: TimetableApproveChangeRequestRequest): Response<TimetableSubmitChangeRequest201Response>

    /**
     * POST timetable/versions/{versionId}/entries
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
     * @param versionId 
     * @param timetableCreateEntryRequest 
     * @return [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner]
     */
    @POST("timetable/versions/{versionId}/entries")
    suspend fun timetableCreateEntry(@Path("versionId") versionId: kotlin.Int, @Body timetableCreateEntryRequest: TimetableCreateEntryRequest): Response<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>

    /**
     * DELETE timetable/entries/{entryId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param entryId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("timetable/entries/{entryId}")
    suspend fun timetableDeleteEntry(@Path("entryId") entryId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE timetable/versions/{versionId}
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
     * @param versionId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("timetable/versions/{versionId}")
    suspend fun timetableDeleteVersion(@Path("versionId") versionId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * POST timetable/versions/generate
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param timetableGenerateVersionRequest 
     * @return [TimetableListVersions200ResponseInner]
     */
    @POST("timetable/versions/generate")
    suspend fun timetableGenerateVersion(@Body timetableGenerateVersionRequest: TimetableGenerateVersionRequest): Response<TimetableListVersions200ResponseInner>

    /**
     * GET timetable/versions/{versionId}/history
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param versionId 
     * @return [kotlin.collections.List<TimetableGetVersionHistory200ResponseInner>]
     */
    @GET("timetable/versions/{versionId}/history")
    suspend fun timetableGetVersionHistory(@Path("versionId") versionId: kotlin.Int): Response<kotlin.collections.List<TimetableGetVersionHistory200ResponseInner>>

    /**
     * GET timetable/versions/{versionId}/entries
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param versionId 
     * @return [kotlin.collections.List<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>]
     */
    @GET("timetable/versions/{versionId}/entries")
    suspend fun timetableListEntries(@Path("versionId") versionId: kotlin.Int): Response<kotlin.collections.List<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>>

    /**
     * GET timetable/pending-change-requests
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<TimetableSubmitChangeRequest201Response>]
     */
    @GET("timetable/pending-change-requests")
    suspend fun timetableListPendingChangeRequests(): Response<kotlin.collections.List<TimetableSubmitChangeRequest201Response>>

    /**
     * GET timetable/versions
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<TimetableListVersions200ResponseInner>]
     */
    @GET("timetable/versions")
    suspend fun timetableListVersions(): Response<kotlin.collections.List<TimetableListVersions200ResponseInner>>

    /**
     * GET timetable/my-change-requests
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<TimetableSubmitChangeRequest201Response>]
     */
    @GET("timetable/my-change-requests")
    suspend fun timetableMyChangeRequests(): Response<kotlin.collections.List<TimetableSubmitChangeRequest201Response>>

    /**
     * GET timetable/my-timetable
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
     * @param studyProgramId 
     * @param semester 
     * @param academicYear 
     * @return [kotlin.collections.List<TimetableMyTimetable200ResponseInner>]
     */
    @GET("timetable/my-timetable")
    suspend fun timetableMyTimetable(@Query("studyProgramId") studyProgramId: kotlin.Int, @Query("semester") semester: kotlin.Int, @Query("academicYear") academicYear: kotlin.String): Response<kotlin.collections.List<TimetableMyTimetable200ResponseInner>>

    /**
     * POST timetable/versions/{versionId}/publish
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
     * @param versionId 
     * @return [TimetableListVersions200ResponseInner]
     */
    @POST("timetable/versions/{versionId}/publish")
    suspend fun timetablePublishVersion(@Path("versionId") versionId: kotlin.Int): Response<TimetableListVersions200ResponseInner>

    /**
     * POST timetable/change-requests/{requestId}/reject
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
     * @param requestId 
     * @param timetableApproveChangeRequestRequest 
     * @return [TimetableSubmitChangeRequest201Response]
     */
    @POST("timetable/change-requests/{requestId}/reject")
    suspend fun timetableRejectChangeRequest(@Path("requestId") requestId: kotlin.Int, @Body timetableApproveChangeRequestRequest: TimetableApproveChangeRequestRequest): Response<TimetableSubmitChangeRequest201Response>

    /**
     * POST timetable/change-requests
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
     * @param timetableSubmitChangeRequestRequest 
     * @return [TimetableSubmitChangeRequest201Response]
     */
    @POST("timetable/change-requests")
    suspend fun timetableSubmitChangeRequest(@Body timetableSubmitChangeRequestRequest: TimetableSubmitChangeRequestRequest): Response<TimetableSubmitChangeRequest201Response>

    /**
     * PATCH timetable/entries/{entryId}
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
     * @param entryId 
     * @param timetableUpdateEntryRequest 
     * @return [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner]
     */
    @PATCH("timetable/entries/{entryId}")
    suspend fun timetableUpdateEntry(@Path("entryId") entryId: kotlin.Int, @Body timetableUpdateEntryRequest: TimetableUpdateEntryRequest): Response<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>

}
