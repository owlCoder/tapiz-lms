package rs.tapizlms.app.data.remote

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
import rs.tapizlms.app.data.model.ChangePasswordRequest
import rs.tapizlms.app.data.model.DeactivateAccountRequest
import rs.tapizlms.app.data.model.EffectiveLicenseSnapshot
import rs.tapizlms.app.data.model.LoginRequest
import rs.tapizlms.app.data.model.LoginResponse
import rs.tapizlms.app.data.model.PlanCatalog
import rs.tapizlms.app.data.model.Material
import rs.tapizlms.app.data.model.DocumentTree
import rs.tapizlms.app.data.model.RenameDocumentRequest
import rs.tapizlms.app.data.model.RenameFolderRequest
import rs.tapizlms.app.data.model.PostAttachmentUrl
import rs.tapizlms.app.data.model.PostSummary
import rs.tapizlms.app.data.model.SharedUnseenCount
import rs.tapizlms.app.data.model.StudentFormResponse
import rs.tapizlms.app.data.model.StudentFormSubmitRequest
import rs.tapizlms.app.data.model.StudentFormSummary
import rs.tapizlms.app.data.model.StudentFormView
import rs.tapizlms.app.data.model.MessageResponse
import rs.tapizlms.app.data.model.MyAttendanceResponse
import rs.tapizlms.app.data.model.BookSlotRequest
import rs.tapizlms.app.data.model.NewsPost
import rs.tapizlms.app.data.model.NotificationPage
import rs.tapizlms.app.data.model.OfficeHoursBooking
import rs.tapizlms.app.data.model.QrConfirmRequest
import rs.tapizlms.app.data.model.OfficeHoursSlot
import rs.tapizlms.app.data.model.AttemptResult
import rs.tapizlms.app.data.model.QuizAttemptStart
import rs.tapizlms.app.data.model.QuizPage
import rs.tapizlms.app.data.model.QuizSubmitRequest
import rs.tapizlms.app.data.model.SaveDraftRequest
import rs.tapizlms.app.data.model.UnreadCountResponse
import rs.tapizlms.app.data.model.Faculty
import rs.tapizlms.app.data.model.RegisterRequest
import rs.tapizlms.app.data.model.RefreshSessionRequest
import rs.tapizlms.app.data.model.RequestPasswordResetRequest
import rs.tapizlms.app.data.model.ScanRequest
import rs.tapizlms.app.data.model.StudentScoreSubject
import rs.tapizlms.app.data.model.StudentSheetView
import rs.tapizlms.app.data.model.StudyProgram
import rs.tapizlms.app.data.model.Toggle2faRequest
import rs.tapizlms.app.data.model.TotpConfirmRequest
import rs.tapizlms.app.data.model.TotpConfirmResponse
import rs.tapizlms.app.data.model.TotpSetup
import rs.tapizlms.app.data.model.TwoFactorStatus
import rs.tapizlms.app.data.model.University
import rs.tapizlms.app.data.model.UpdateStudentProfileRequest
import rs.tapizlms.app.data.model.Session
import rs.tapizlms.app.data.model.StudentProfile
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.model.Verify2faRequest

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

    // ---- Posts (subject announcements) ----
    @GET("posts/subject/{subjectId}")
    suspend fun subjectPosts(
        @Path("subjectId") subjectId: Int,
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 50,
    ): List<PostSummary>

    /** Returns a signed `{ url }` to open the attachment (not a stream). */
    @GET("posts/attachments/{attachmentId}/download")
    suspend fun postAttachmentUrl(@Path("attachmentId") attachmentId: Int): PostAttachmentUrl

    // ---- Documents (assistant shared docs, read-only on mobile) ----
    @GET("documents/subject/{subjectId}/tree")
    suspend fun documentTree(@Path("subjectId") subjectId: Int): DocumentTree

    @GET("documents/shared/unseen-count")
    suspend fun unseenSharedDocuments(): SharedUnseenCount

    @POST("documents/shared/seen")
    suspend fun markSharedDocumentsSeen(): MessageResponse

    @PATCH("documents/{id}")
    suspend fun renameDocument(@Path("id") id: Int, @Body body: RenameDocumentRequest): MessageResponse

    @DELETE("documents/{id}")
    suspend fun deleteDocument(@Path("id") id: Int): MessageResponse

    @PATCH("document-folders/{id}")
    suspend fun renameDocumentFolder(@Path("id") id: Int, @Body body: RenameFolderRequest): MessageResponse

    @DELETE("document-folders/{id}")
    suspend fun deleteDocumentFolder(@Path("id") id: Int): MessageResponse

    // ---- Forms (subject-linked, student-facing) ----
    @GET("forms/subject/{subjectId}/open")
    suspend fun openSubjectForms(@Path("subjectId") subjectId: Int): List<StudentFormSummary>

    @GET("forms/{id}/student-view")
    suspend fun studentFormView(@Path("id") id: Int): StudentFormView

    /** The student's own response, or null when not yet submitted. */
    @GET("forms/{id}/my-response")
    suspend fun myFormResponse(@Path("id") id: Int): StudentFormResponse?

    @POST("forms/{id}/submit-auth")
    suspend fun submitFormAuth(@Path("id") id: Int, @Body body: StudentFormSubmitRequest): MessageResponse

    // ---- Plan / license (feature gating) ----
    @GET("plan/catalog")
    suspend fun planCatalog(): PlanCatalog

    /** Only resolvable for non-super-admins bound to a faculty/university (400 otherwise). */
    @GET("license/current")
    suspend fun licenseCurrent(): EffectiveLicenseSnapshot
}
