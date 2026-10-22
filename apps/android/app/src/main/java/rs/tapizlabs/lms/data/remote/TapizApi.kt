package rs.tapizlabs.lms.data.remote

import okhttp3.ResponseBody
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Headers
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.http.Streaming
import rs.tapizlabs.lms.data.model.LoginRequest
import rs.tapizlabs.lms.data.model.LoginResponse
import rs.tapizlabs.lms.data.model.RenameDocumentRequest
import rs.tapizlabs.lms.data.model.StudentFormResponse
import rs.tapizlabs.lms.data.model.StudentFormSubmitRequest
import rs.tapizlabs.lms.data.model.StudentFormView
import rs.tapizlabs.lms.data.model.MessageResponse
import rs.tapizlabs.lms.data.model.QrConfirmRequest
import rs.tapizlabs.lms.data.model.AttemptResult
import rs.tapizlabs.lms.data.model.QuizAttemptStart
import rs.tapizlabs.lms.data.model.QuizPage
import rs.tapizlabs.lms.data.model.QuizSubmitRequest
import rs.tapizlabs.lms.data.model.SaveDraftRequest
import rs.tapizlabs.lms.data.model.RegisterRequest
import rs.tapizlabs.lms.data.model.RefreshSessionRequest
import rs.tapizlabs.lms.data.model.Toggle2faRequest
import rs.tapizlabs.lms.data.model.TotpConfirmRequest
import rs.tapizlabs.lms.data.model.TotpConfirmResponse
import rs.tapizlabs.lms.data.model.TotpSetup
import rs.tapizlabs.lms.data.model.TwoFactorStatus
import rs.tapizlabs.lms.data.model.Verify2faRequest

/**
 * Retrofit surface for the student-facing slice of the Tapiz REST API.
 * Base URL is `https://tapiz-api-prod.vercel.app/api/` (see BuildConfig.API_BASE_URL).
 */
interface TapizApi {

    // Nullable top-level JSON needs a raw body: generated Retrofit DTOs cannot decode literal null.
    @GET("flashcards/sets/{id}/share")
    suspend fun flashcardShareRaw(@Path("id") id: Int): retrofit2.Response<ResponseBody>
    @GET("teams/subjects/{subjectId}/my")
    suspend fun myTeamRaw(@Path("subjectId") subjectId: Int): retrofit2.Response<ResponseBody>
    @GET("knowledge/practical/{activityId}/my-submission")
    suspend fun mySubmissionRaw(@Path("activityId") activityId: Int): retrofit2.Response<ResponseBody>

    // Multipart routes remain outside RouteContract; the API still validates MIME, size and ownership.
    @retrofit2.http.Multipart
    @POST("knowledge/practical/{activityId}/submit")
    suspend fun submitPractical(@Path("activityId") activityId: Int, @retrofit2.http.Part file: okhttp3.MultipartBody.Part): retrofit2.Response<ResponseBody>

    @retrofit2.http.Multipart
    @POST("materials/{id}/attachments")
    suspend fun uploadMaterial(@Path("id") id: Int, @retrofit2.http.Part file: okhttp3.MultipartBody.Part): retrofit2.Response<ResponseBody>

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

    /** Raw license snapshot — returns ResponseBody to avoid enum deserialization
     *  failures when the backend uses a plan name (e.g. "campus") not in the
     *  generated Plan enum (starter/pro/institution). */
    @GET("licenses/current")
    suspend fun licenseCurrentRaw(): retrofit2.Response<ResponseBody>

    // studentProfile()/updateStudentProfile()/changePassword()/requestPasswordReset() migrated to
    // the generated AuthApi — see AuthRepository.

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
    // deactivateAccount() migrated to the generated AuthApi — see AuthRepository.

    // ---- Subjects ----
    // enrolledSubjects()/browsableSubjects()/selfEnroll() migrated to the generated SubjectsApi —
    // see StudentRepository.

    // ---- Materials ----
    // materials() (grouped list) migrated to the generated MaterialsApi — see StudentRepository.
    @GET("materials/attachments/{attachmentId}/download")
    @Streaming
    suspend fun downloadAttachment(@Path("attachmentId") attachmentId: Int): ResponseBody

    // ---- Attendance ----
    // myAttendance()/scanAttendance() migrated to the generated AttendanceApi — see
    // StudentRepository.

    // ---- Score sheets (Moji poeni) ----
    // studentScoreSubjects()/studentScoreSheet() migrated to the generated ScoresheetApi — see
    // ScoreRepository.

    // ---- Institutions (public lookups for registration) ----
    // universities()/faculties()/studyPrograms() migrated to the generated InstitutionsApi — see
    // InstitutionRepository.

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
    // subjectPosts()/postAttachmentUrl() migrated to the generated PostsApi — see PostRepository.

    // ---- Documents (assistant shared docs, read-only on mobile) ----
    // documentTree()/deleteDocument()/renameDocumentFolder()/deleteDocumentFolder() migrated to
    // the generated DocumentsApi — see DocumentRepository. The old unseen-shared badge endpoints
    // are no longer part of the current REST contract. renameDocument stays here because
    // documentUpdate is excluded from Android codegen (see documentsContracts.ts).
    @PATCH("documents/{id}")
    suspend fun renameDocument(@Path("id") id: Int, @Body body: RenameDocumentRequest): MessageResponse

    // ---- Forms (subject-linked, student-facing) ----
    // openSubjectForms() migrated to the generated FormsApi — see FormRepository.
    @GET("forms/{id}/student-view")
    suspend fun studentFormView(@Path("id") id: Int): StudentFormView

    /** The student's own response, or null when not yet submitted. */
    @GET("forms/{id}/my-response")
    suspend fun myFormResponse(@Path("id") id: Int): retrofit2.Response<ResponseBody>

    @POST("forms/{id}/submit-auth")
    suspend fun submitFormAuth(@Path("id") id: Int, @Body body: StudentFormSubmitRequest): MessageResponse

}
