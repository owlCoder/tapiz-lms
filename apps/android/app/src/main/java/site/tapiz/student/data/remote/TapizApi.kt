package site.tapiz.student.data.remote

import okhttp3.ResponseBody
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Headers
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.http.Streaming
import site.tapiz.student.data.model.ChangePasswordRequest
import site.tapiz.student.data.model.DeactivateAccountRequest
import site.tapiz.student.data.model.LoginRequest
import site.tapiz.student.data.model.LoginResponse
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MessageResponse
import site.tapiz.student.data.model.MyAttendanceResponse
import site.tapiz.student.data.model.BookSlotRequest
import site.tapiz.student.data.model.NewsPost
import site.tapiz.student.data.model.NotificationPage
import site.tapiz.student.data.model.OfficeHoursBooking
import site.tapiz.student.data.model.QrConfirmRequest
import site.tapiz.student.data.model.OfficeHoursSlot
import site.tapiz.student.data.model.AttemptResult
import site.tapiz.student.data.model.QuizAttemptStart
import site.tapiz.student.data.model.QuizPage
import site.tapiz.student.data.model.QuizSubmitRequest
import site.tapiz.student.data.model.SaveDraftRequest
import site.tapiz.student.data.model.UnreadCountResponse
import site.tapiz.student.data.model.Faculty
import site.tapiz.student.data.model.RegisterRequest
import site.tapiz.student.data.model.RefreshSessionRequest
import site.tapiz.student.data.model.RequestPasswordResetRequest
import site.tapiz.student.data.model.ScanRequest
import site.tapiz.student.data.model.StudentScoreSubject
import site.tapiz.student.data.model.StudentSheetView
import site.tapiz.student.data.model.StudyProgram
import site.tapiz.student.data.model.Toggle2faRequest
import site.tapiz.student.data.model.TotpConfirmRequest
import site.tapiz.student.data.model.TotpConfirmResponse
import site.tapiz.student.data.model.TotpSetup
import site.tapiz.student.data.model.TwoFactorStatus
import site.tapiz.student.data.model.University
import site.tapiz.student.data.model.UpdateStudentProfileRequest
import site.tapiz.student.data.model.Session
import site.tapiz.student.data.model.StudentProfile
import site.tapiz.student.data.model.Subject
import site.tapiz.student.data.model.Verify2faRequest

/**
 * Retrofit surface for the student-facing slice of the Tapiz REST API.
 * Base URL is `https://api.tapiz.site/api/` (see BuildConfig.API_BASE_URL).
 */
interface TapizApi {

    // ---- Auth ----
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @POST("auth/register")
    suspend fun register(@Body body: RegisterRequest): MessageResponse

    @POST("auth/verify-2fa")
    suspend fun verify2fa(@Body body: Verify2faRequest): LoginResponse

    /**
     * Approve a web (desktop) login by confirming the QR token. Requires the
     * `x-tapiz-client: qr-confirm` header the backend checks. Returns `{ ok }`.
     */
    @Headers("x-tapiz-client: qr-confirm")
    @POST("auth/qr/confirm")
    suspend fun qrConfirm(@Body body: QrConfirmRequest): MessageResponse

    /** Rotates the mobile access + refresh token pair. */
    @POST("auth/refresh")
    suspend fun refresh(@Body body: RefreshSessionRequest): LoginResponse

    @GET("auth/student-profile")
    suspend fun studentProfile(): StudentProfile

    @PATCH("auth/student-profile")
    suspend fun updateStudentProfile(@Body body: UpdateStudentProfileRequest): MessageResponse

    @POST("auth/change-password")
    suspend fun changePassword(@Body body: ChangePasswordRequest): MessageResponse

    @POST("auth/request-password-reset")
    suspend fun requestPasswordReset(@Body body: RequestPasswordResetRequest): MessageResponse

    // ---- 2FA / TOTP ----
    @GET("auth/2fa-status")
    suspend fun twoFactorStatus(): TwoFactorStatus

    @POST("auth/toggle-2fa")
    suspend fun toggle2fa(@Body body: Toggle2faRequest): MessageResponse

    @POST("auth/2fa/totp/init")
    suspend fun initTotp(): TotpSetup

    @POST("auth/2fa/totp/confirm")
    suspend fun confirmTotp(@Body body: TotpConfirmRequest): TotpConfirmResponse

    // ---- Account ----
    @POST("auth/deactivate-student-account")
    suspend fun deactivateAccount(@Body body: DeactivateAccountRequest): MessageResponse

    // ---- Subjects ----
    @GET("subjects/enrolled")
    suspend fun enrolledSubjects(): List<Subject>

    @GET("subjects/browsable")
    suspend fun browsableSubjects(): List<Subject>

    @POST("subjects/{id}/self-enroll")
    suspend fun selfEnroll(@Path("id") subjectId: Int): MessageResponse

    // ---- Sessions ----
    @GET("sessions/student")
    suspend fun studentSessions(@Query("subjectId") subjectId: Int): List<Session>

    // ---- Materials ----
    @GET("materials/subject/{subjectId}/grouped")
    suspend fun materials(@Path("subjectId") subjectId: Int): List<Material>

    @GET("materials/attachments/{attachmentId}/download")
    @Streaming
    suspend fun downloadAttachment(@Path("attachmentId") attachmentId: Int): ResponseBody

    // ---- Attendance ----
    @GET("attendance/my")
    suspend fun myAttendance(@Query("subjectId") subjectId: Int): MyAttendanceResponse

    @POST("attendance/scan")
    suspend fun scanAttendance(@Body body: ScanRequest): MessageResponse

    // ---- Score sheets (Moji poeni) ----
    @GET("score-sheets/student/subjects")
    suspend fun studentScoreSubjects(): List<StudentScoreSubject>

    @GET("score-sheets/student/sheet/{sheetId}")
    suspend fun studentScoreSheet(@Path("sheetId") sheetId: Int): StudentSheetView

    // ---- Notifications ----
    @GET("notifications")
    suspend fun notifications(
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 50,
    ): NotificationPage

    @GET("notifications/unread-count")
    suspend fun unreadNotificationCount(): UnreadCountResponse

    @POST("notifications/read-all")
    suspend fun markAllNotificationsRead(): MessageResponse

    @PATCH("notifications/{id}/read")
    suspend fun markNotificationRead(@Path("id") id: Int): MessageResponse

    // ---- News (ecosystem announcements, public) ----
    @GET("news/public")
    suspend fun publicNews(): List<NewsPost>

    // ---- Institutions (public lookups for registration) ----
    @GET("institutions/universities")
    suspend fun universities(): List<University>

    @GET("institutions/universities/{univId}/faculties")
    suspend fun faculties(@Path("univId") universityId: Int): List<Faculty>

    @GET("institutions/faculties/{facId}/study-programs")
    suspend fun studyPrograms(@Path("facId") facultyId: Int): List<StudyProgram>

    // ---- Office hours (consultations) ----
    @GET("office-hours/subject/{subjectId}")
    suspend fun officeHoursSlots(@Path("subjectId") subjectId: Int): List<OfficeHoursSlot>

    @GET("office-hours/my-bookings")
    suspend fun myOfficeHoursBookings(): List<OfficeHoursBooking>

    @POST("office-hours/slots/{slotId}/book")
    suspend fun bookOfficeHoursSlot(
        @Path("slotId") slotId: Int,
        @Body body: BookSlotRequest,
    ): OfficeHoursBooking

    @DELETE("office-hours/slots/{slotId}/book")
    suspend fun cancelOfficeHoursBooking(@Path("slotId") slotId: Int): MessageResponse

    // ---- Quizzes (knowledge) ----
    @GET("knowledge/quizzes/subject/{subjectId}")
    suspend fun quizzes(
        @Path("subjectId") subjectId: Int,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 50,
    ): QuizPage

    @POST("knowledge/quizzes/{quizId}/start")
    suspend fun startQuizAttempt(@Path("quizId") quizId: Int): QuizAttemptStart

    @GET("knowledge/quizzes/{quizId}/my-attempts")
    suspend fun myQuizAttempts(@Path("quizId") quizId: Int): List<AttemptResult>

    @PATCH("knowledge/attempts/{attemptId}/draft")
    suspend fun saveQuizDraft(
        @Path("attemptId") attemptId: Int,
        @Body body: SaveDraftRequest,
    ): MessageResponse

    @POST("knowledge/attempts/{attemptId}/submit")
    suspend fun submitQuizAttempt(
        @Path("attemptId") attemptId: Int,
        @Body body: QuizSubmitRequest,
    ): AttemptResult

    @GET("knowledge/attempts/{attemptId}/result")
    suspend fun quizAttemptResult(@Path("attemptId") attemptId: Int): AttemptResult
}
