package site.tapiz.student.data.remote

import okhttp3.ResponseBody
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.http.Streaming
import site.tapiz.student.data.model.LoginRequest
import site.tapiz.student.data.model.LoginResponse
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MessageResponse
import site.tapiz.student.data.model.MyAttendanceResponse
import site.tapiz.student.data.model.RegisterRequest
import site.tapiz.student.data.model.ScanRequest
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

    /** Reissues a fresh JWT for the currently authenticated user. */
    @POST("auth/refresh")
    suspend fun refresh(): LoginResponse

    @GET("auth/student-profile")
    suspend fun studentProfile(): StudentProfile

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
}
