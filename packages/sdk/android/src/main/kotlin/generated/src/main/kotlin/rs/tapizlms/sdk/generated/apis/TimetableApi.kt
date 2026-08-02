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
import rs.tapizlms.sdk.generated.models.TimetableCreateRoomAvailabilityRequest
import rs.tapizlms.sdk.generated.models.TimetableCreateStudentGroupRequest
import rs.tapizlms.sdk.generated.models.TimetableCreateTeacherAvailabilityRequest
import rs.tapizlms.sdk.generated.models.TimetableGenerateVersion200Response
import rs.tapizlms.sdk.generated.models.TimetableGenerateVersionRequest
import rs.tapizlms.sdk.generated.models.TimetableGetVersionHistory200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner
import rs.tapizlms.sdk.generated.models.TimetableListRoomAvailability200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableListStudentGroups200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableListTeacherAvailability200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableListVersions200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableMyTimetable200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableSubmitChangeRequest201Response
import rs.tapizlms.sdk.generated.models.TimetableSubmitChangeRequestRequest
import rs.tapizlms.sdk.generated.models.TimetableUpdateEntryRequest
import rs.tapizlms.sdk.generated.models.TimetableUpdateStudentGroupRequest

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
     *  - 503: Feature temporarily unavailable
     *
     * @param requestId 
     * @param timetableApproveChangeRequestRequest 
     * @return [TimetableSubmitChangeRequest201Response]
     */
    @POST("timetable/change-requests/{requestId}/approve")
    suspend fun timetableApproveChangeRequest(@Path("requestId") requestId: kotlin.Int, @Body timetableApproveChangeRequestRequest: TimetableApproveChangeRequestRequest): Response<TimetableSubmitChangeRequest201Response>

    /**
     * GET timetable/entries/{entryId}/conflicts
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
     * @param entryId 
     * @param dayOfWeek 
     * @param startTime 
     * @param endTime 
     * @param roomId  (optional)
     * @param instructorIds  (optional)
     * @return [kotlin.collections.List<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>]
     */
    @GET("timetable/entries/{entryId}/conflicts")
    suspend fun timetableCheckEntryConflicts(@Path("entryId") entryId: kotlin.Int, @Query("dayOfWeek") dayOfWeek: kotlin.Int, @Query("startTime") startTime: kotlin.String, @Query("endTime") endTime: kotlin.String, @Query("roomId") roomId: kotlin.Int? = null, @Query("instructorIds") instructorIds: kotlin.String? = null): Response<kotlin.collections.List<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>>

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
     *  - 503: Feature temporarily unavailable
     *
     * @param versionId 
     * @param timetableCreateEntryRequest 
     * @return [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner]
     */
    @POST("timetable/versions/{versionId}/entries")
    suspend fun timetableCreateEntry(@Path("versionId") versionId: kotlin.Int, @Body timetableCreateEntryRequest: TimetableCreateEntryRequest): Response<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>

    /**
     * POST timetable/room-availability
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
     * @param timetableCreateRoomAvailabilityRequest 
     * @return [TimetableListRoomAvailability200ResponseInner]
     */
    @POST("timetable/room-availability")
    suspend fun timetableCreateRoomAvailability(@Body timetableCreateRoomAvailabilityRequest: TimetableCreateRoomAvailabilityRequest): Response<TimetableListRoomAvailability200ResponseInner>

    /**
     * POST timetable/student-groups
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
     * @param timetableCreateStudentGroupRequest 
     * @return [TimetableListStudentGroups200ResponseInner]
     */
    @POST("timetable/student-groups")
    suspend fun timetableCreateStudentGroup(@Body timetableCreateStudentGroupRequest: TimetableCreateStudentGroupRequest): Response<TimetableListStudentGroups200ResponseInner>

    /**
     * POST timetable/teacher-availability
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
     * @param timetableCreateTeacherAvailabilityRequest 
     * @return [TimetableListTeacherAvailability200ResponseInner]
     */
    @POST("timetable/teacher-availability")
    suspend fun timetableCreateTeacherAvailability(@Body timetableCreateTeacherAvailabilityRequest: TimetableCreateTeacherAvailabilityRequest): Response<TimetableListTeacherAvailability200ResponseInner>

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
     *  - 503: Feature temporarily unavailable
     *
     * @param entryId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("timetable/entries/{entryId}")
    suspend fun timetableDeleteEntry(@Path("entryId") entryId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE timetable/room-availability/{roomId}/{availabilityId}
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
     * @param availabilityId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("timetable/room-availability/{roomId}/{availabilityId}")
    suspend fun timetableDeleteRoomAvailability(@Path("roomId") roomId: kotlin.Int, @Path("availabilityId") availabilityId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE timetable/student-groups/{groupId}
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
     * @param groupId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("timetable/student-groups/{groupId}")
    suspend fun timetableDeleteStudentGroup(@Path("groupId") groupId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE timetable/teacher-availability/{assistantId}/{availabilityId}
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
     * @param assistantId 
     * @param availabilityId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("timetable/teacher-availability/{assistantId}/{availabilityId}")
    suspend fun timetableDeleteTeacherAvailability(@Path("assistantId") assistantId: kotlin.Int, @Path("availabilityId") availabilityId: kotlin.Int): Response<NotificationMarkAllRead200Response>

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
     *  - 503: Feature temporarily unavailable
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
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param timetableGenerateVersionRequest 
     * @return [TimetableGenerateVersion200Response]
     */
    @POST("timetable/versions/generate")
    suspend fun timetableGenerateVersion(@Body timetableGenerateVersionRequest: TimetableGenerateVersionRequest): Response<TimetableGenerateVersion200Response>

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
     *  - 503: Feature temporarily unavailable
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
     *  - 503: Feature temporarily unavailable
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
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<TimetableSubmitChangeRequest201Response>]
     */
    @GET("timetable/pending-change-requests")
    suspend fun timetableListPendingChangeRequests(): Response<kotlin.collections.List<TimetableSubmitChangeRequest201Response>>

    /**
     * GET timetable/room-availability/{roomId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param roomId 
     * @return [kotlin.collections.List<TimetableListRoomAvailability200ResponseInner>]
     */
    @GET("timetable/room-availability/{roomId}")
    suspend fun timetableListRoomAvailability(@Path("roomId") roomId: kotlin.Int): Response<kotlin.collections.List<TimetableListRoomAvailability200ResponseInner>>

    /**
     * GET timetable/student-groups
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<TimetableListStudentGroups200ResponseInner>]
     */
    @GET("timetable/student-groups")
    suspend fun timetableListStudentGroups(): Response<kotlin.collections.List<TimetableListStudentGroups200ResponseInner>>

    /**
     * GET timetable/teacher-availability/{assistantId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param assistantId 
     * @return [kotlin.collections.List<TimetableListTeacherAvailability200ResponseInner>]
     */
    @GET("timetable/teacher-availability/{assistantId}")
    suspend fun timetableListTeacherAvailability(@Path("assistantId") assistantId: kotlin.Int): Response<kotlin.collections.List<TimetableListTeacherAvailability200ResponseInner>>

    /**
     * GET timetable/versions
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @return [kotlin.collections.List<TimetableListVersions200ResponseInner>]
     */
    @GET("timetable/versions")
    suspend fun timetableListVersions(): Response<kotlin.collections.List<TimetableListVersions200ResponseInner>>

    /**
     * POST timetable/entries/{entryId}/lock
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
     * @param entryId 
     * @return [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner]
     */
    @POST("timetable/entries/{entryId}/lock")
    suspend fun timetableLockEntry(@Path("entryId") entryId: kotlin.Int): Response<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>

    /**
     * GET timetable/my-change-requests
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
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
     *  - 304: No content
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param studyProgramId 
     * @param semester 
     * @param academicYear 
     * @return [kotlin.collections.List<TimetableMyTimetable200ResponseInner>]
     */
    @GET("timetable/my-timetable")
    suspend fun timetableMyTimetable(@Query("studyProgramId") studyProgramId: kotlin.Int, @Query("semester") semester: kotlin.Int, @Query("academicYear") academicYear: kotlin.String): Response<kotlin.collections.List<TimetableMyTimetable200ResponseInner>>

    /**
     * GET timetable/my-timetable/current
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 304: No content
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *  - 503: Feature temporarily unavailable
     *
     * @param academicYear 
     * @return [kotlin.collections.List<TimetableMyTimetable200ResponseInner>]
     */
    @GET("timetable/my-timetable/current")
    suspend fun timetableMyTimetableForYear(@Query("academicYear") academicYear: kotlin.String): Response<kotlin.collections.List<TimetableMyTimetable200ResponseInner>>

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
     *  - 503: Feature temporarily unavailable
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
     *  - 503: Feature temporarily unavailable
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
     *  - 503: Feature temporarily unavailable
     *
     * @param timetableSubmitChangeRequestRequest 
     * @return [TimetableSubmitChangeRequest201Response]
     */
    @POST("timetable/change-requests")
    suspend fun timetableSubmitChangeRequest(@Body timetableSubmitChangeRequestRequest: TimetableSubmitChangeRequestRequest): Response<TimetableSubmitChangeRequest201Response>

    /**
     * DELETE timetable/entries/{entryId}/lock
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
     * @param entryId 
     * @return [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner]
     */
    @DELETE("timetable/entries/{entryId}/lock")
    suspend fun timetableUnlockEntry(@Path("entryId") entryId: kotlin.Int): Response<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>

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
     *  - 503: Feature temporarily unavailable
     *
     * @param entryId 
     * @param timetableUpdateEntryRequest 
     * @return [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner]
     */
    @PATCH("timetable/entries/{entryId}")
    suspend fun timetableUpdateEntry(@Path("entryId") entryId: kotlin.Int, @Body timetableUpdateEntryRequest: TimetableUpdateEntryRequest): Response<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>

    /**
     * PATCH timetable/student-groups/{groupId}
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
     * @param groupId 
     * @param timetableUpdateStudentGroupRequest 
     * @return [TimetableListStudentGroups200ResponseInner]
     */
    @PATCH("timetable/student-groups/{groupId}")
    suspend fun timetableUpdateStudentGroup(@Path("groupId") groupId: kotlin.Int, @Body timetableUpdateStudentGroupRequest: TimetableUpdateStudentGroupRequest): Response<TimetableListStudentGroups200ResponseInner>

}
