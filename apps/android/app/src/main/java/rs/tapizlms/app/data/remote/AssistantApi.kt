package rs.tapizlms.app.data.remote

import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.http.PUT
import rs.tapizlms.app.data.model.AssistantScoreSheet
import rs.tapizlms.app.data.model.AssistantSheetView
import rs.tapizlms.app.data.model.AssistantAttendanceRecord
import rs.tapizlms.app.data.model.AttendanceRecordPage
import rs.tapizlms.app.data.model.AttendanceStats
import rs.tapizlms.app.data.model.AvailableStudentPage
import rs.tapizlms.app.data.model.BulkAttendanceResponse
import rs.tapizlms.app.data.model.EnrollBulkRequest
import rs.tapizlms.app.data.model.EnrollBulkResponse
import rs.tapizlms.app.data.model.EnrollStudentRequest
import rs.tapizlms.app.data.model.EnrolledStudent
import rs.tapizlms.app.data.model.FormDetail
import rs.tapizlms.app.data.model.FormResponseStats
import rs.tapizlms.app.data.model.FormResponses
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.data.model.GenerateSessionRequest
import rs.tapizlms.app.data.model.InvalidateSessionRequest
import rs.tapizlms.app.data.model.ManagedSession
import rs.tapizlms.app.data.model.ManualAttendanceRequest
import rs.tapizlms.app.data.model.ManualBulkAttendanceRequest
import rs.tapizlms.app.data.model.MessageResponse
import rs.tapizlms.app.data.model.QrSession
import rs.tapizlms.app.data.model.SetScoreCellRequest
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.model.UpdateSubjectRequest

/**
 * Retrofit surface for the assistant-facing slice of the Tapiz REST API. Kept
 * separate from [TapizApi] (the student/auth slice) so each role's contract stays
 * cohesive. Every endpoint here is `authorize("assistant")`; forms/analytics also
 * carry `requireFeature` guards (handled as lock states in the UI).
 */
interface AssistantApi {

    // ---- Account profile ----
    @GET("auth/assistant-profile")
    suspend fun profile(): rs.tapizlms.app.data.model.AssistantProfile

    @PATCH("auth/assistant-profile")
    suspend fun updateProfile(@Body body: rs.tapizlms.app.data.model.UpdateAssistantProfileRequest): MessageResponse

    // ---- Subjects ----
    @GET("subjects/my")
    suspend fun mySubjects(): List<Subject>

    @GET("subjects/my/inactive")
    suspend fun myInactiveSubjects(): List<Subject>

    @PATCH("subjects/{id}")
    suspend fun updateSubject(@Path("id") subjectId: Int, @Body body: UpdateSubjectRequest): Subject

    @DELETE("subjects/{id}")
    suspend fun archiveSubject(@Path("id") subjectId: Int): MessageResponse

    @PATCH("subjects/{id}/activate")
    suspend fun activateSubject(@Path("id") subjectId: Int): MessageResponse

    // ---- Students on a subject ----
    @GET("subjects/{id}/students")
    suspend fun enrolledStudents(@Path("id") subjectId: Int): List<EnrolledStudent>

    @GET("subjects/{id}/available-students")
    suspend fun availableStudents(
        @Path("id") subjectId: Int,
        @Query("search") search: String? = null,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20,
    ): AvailableStudentPage

    @POST("subjects/{id}/enroll")
    suspend fun enrollStudent(@Path("id") subjectId: Int, @Body body: EnrollStudentRequest): MessageResponse

    @POST("subjects/{id}/enroll-bulk")
    suspend fun enrollBulk(@Path("id") subjectId: Int, @Body body: EnrollBulkRequest): EnrollBulkResponse

    @DELETE("subjects/{id}/enroll/{studentId}")
    suspend fun unenrollStudent(@Path("id") subjectId: Int, @Path("studentId") studentId: Int): MessageResponse

    // ---- Attendance (manual) ----
    @POST("attendance/manual")
    suspend fun markAttendance(@Body body: ManualAttendanceRequest): AssistantAttendanceRecord

    @POST("attendance/manual-bulk")
    suspend fun markAttendanceBulk(@Body body: ManualBulkAttendanceRequest): BulkAttendanceResponse

    @GET("attendance/by-session/{id}")
    suspend fun attendanceBySession(@Path("id") sessionId: Int): List<AssistantAttendanceRecord>

    @GET("attendance/all")
    suspend fun allAttendance(
        @Query("subjectId") subjectId: Int,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 50,
    ): AttendanceRecordPage

    @DELETE("attendance/{id}")
    suspend fun deleteAttendance(
        @Path("id") attendanceId: Int,
        @Query("subjectId") subjectId: Int,
    ): MessageResponse

    /** Gated `analytics` — 403 when the plan doesn't include it. */
    @GET("attendance/stats")
    suspend fun attendanceStats(@Query("subjectId") subjectId: Int): AttendanceStats

    // ---- Sessions + QR ----
    @POST("sessions/generate")
    suspend fun generateSession(@Body body: GenerateSessionRequest): QrSession

    @POST("sessions/rotate/{id}")
    suspend fun rotateSession(@Path("id") sessionId: Int): QrSession

    @GET("sessions/active")
    suspend fun activeSessions(@Query("subjectId") subjectId: Int): List<QrSession>

    @GET("sessions")
    suspend fun sessions(@Query("subjectId") subjectId: Int): List<ManagedSession>

    @POST("sessions/invalidate")
    suspend fun invalidateSession(@Body body: InvalidateSessionRequest): MessageResponse

    // ---- Score sheets ----
    @GET("score-sheets")
    suspend fun scoreSheets(@Query("subjectId") subjectId: Int): List<AssistantScoreSheet>

    @GET("score-sheets/{id}")
    suspend fun scoreSheet(@Path("id") sheetId: Int): AssistantSheetView

    @PUT("score-sheets/cells")
    suspend fun setScoreCell(@Body body: SetScoreCellRequest): MessageResponse

    // ---- Forms (read-only, gated 'forms') ----
    @GET("forms")
    suspend fun forms(): List<FormSummary>

    @GET("forms/{id}")
    suspend fun form(@Path("id") formId: Int): FormDetail

    @GET("forms/{id}/responses")
    suspend fun formResponses(@Path("id") formId: Int): FormResponses

    @GET("forms/{id}/response-stats")
    suspend fun formResponseStats(@Path("id") formId: Int): FormResponseStats
}
