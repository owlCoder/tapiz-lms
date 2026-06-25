package rs.tapizlms.app.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import rs.tapizlms.app.data.model.AssistantAttendanceRecord
import rs.tapizlms.app.data.model.EnrollBulkRequest
import rs.tapizlms.app.data.model.EnrollBulkResponse
import rs.tapizlms.app.data.model.EnrollStudentRequest
import rs.tapizlms.app.data.model.FormDetail
import rs.tapizlms.app.data.model.FormResponseStats
import rs.tapizlms.app.data.model.FormResponses
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.data.model.GenerateSessionRequest
import rs.tapizlms.app.data.model.InvalidateSessionRequest
import rs.tapizlms.app.data.model.ManualAttendanceRequest
import rs.tapizlms.app.data.model.MessageResponse
import rs.tapizlms.app.data.model.QrSession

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
    // mySubjects/myInactiveSubjects/updateSubject/archiveSubject/activateSubject/
    // enrolledStudents/availableStudents/unenrollStudent migrated to the generated
    // SubjectsApi — see AssistantSubjectsRepository.kt.

    // ---- Students on a subject ----
    @POST("subjects/{id}/enroll")
    suspend fun enrollStudent(@Path("id") subjectId: Int, @Body body: EnrollStudentRequest): MessageResponse

    @POST("subjects/{id}/enroll-bulk")
    suspend fun enrollBulk(@Path("id") subjectId: Int, @Body body: EnrollBulkRequest): EnrollBulkResponse

    // ---- Attendance (manual) ----
    // markAttendanceBulk/attendanceBySession/deleteAttendance/attendanceStats migrated to the
    // generated AttendanceApi — see AssistantAttendanceRepository. markAttendance (single) stays
    // here: attendanceManualAdd is excluded from Android codegen (see attendanceContracts.ts).
    @POST("attendance/manual")
    suspend fun markAttendance(@Body body: ManualAttendanceRequest): AssistantAttendanceRecord

    // ---- Sessions + QR ----
    // sessions/activeSessions/rotateSession migrated to the generated SessionApi (see
    // AssistantAttendanceRepository.kt). generateSession/invalidateSession stay here: their
    // request bodies use a legacy number-or-numeric-string shape that the Android codegen can't
    // represent, so they're excluded from the Android-filtered OpenAPI spec.
    @POST("sessions/generate")
    suspend fun generateSession(@Body body: GenerateSessionRequest): QrSession

    @POST("sessions/invalidate")
    suspend fun invalidateSession(@Body body: InvalidateSessionRequest): MessageResponse

    // ---- Score sheets ----
    // scoreSheets()/scoreSheet()/setScoreCell() migrated to the generated ScoresheetApi — see
    // AssistantReadRepository.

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
