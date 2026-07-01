package rs.tapizlabs.lms.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import rs.tapizlabs.lms.data.model.AssistantAttendanceRecord
import rs.tapizlabs.lms.data.model.EnrollBulkRequest
import rs.tapizlabs.lms.data.model.EnrollBulkResponse
import rs.tapizlabs.lms.data.model.EnrollStudentRequest
import rs.tapizlabs.lms.data.model.FormResponses
import rs.tapizlabs.lms.data.model.GenerateSessionRequest
import rs.tapizlabs.lms.data.model.InvalidateSessionRequest
import rs.tapizlabs.lms.data.model.ManualAttendanceRequest
import rs.tapizlabs.lms.data.model.MessageResponse
import rs.tapizlabs.lms.data.model.QrSession

/**
 * Retrofit surface for the assistant-facing slice of the Tapiz REST API. Kept
 * separate from [TapizApi] (the student/auth slice) so each role's contract stays
 * cohesive. Every endpoint here is `authorize("assistant")`; forms/analytics also
 * carry `requireFeature` guards (handled as lock states in the UI).
 */
interface AssistantApi {

    // ---- Account profile ----
    @GET("auth/assistant-profile")
    suspend fun profile(): rs.tapizlabs.lms.data.model.AssistantProfile

    @PATCH("auth/assistant-profile")
    suspend fun updateProfile(@Body body: rs.tapizlabs.lms.data.model.UpdateAssistantProfileRequest): MessageResponse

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

    // ---- Forms (gated 'forms') ----
    // Only the raw per-student responses stay here: their `answers` map is a genuine
    // `string | string[]` union the generated client can't model. List/detail/stats/CRUD
    // all go through the generated FormsApi (see AssistantReadRepository).
    @GET("forms/{id}/responses")
    suspend fun formResponses(@Path("id") formId: Int): FormResponses
}
