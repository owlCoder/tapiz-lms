package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response
import rs.tapizlms.sdk.generated.models.SubjectEnrollByCodeRequest
import rs.tapizlms.sdk.generated.models.SubjectEnrollStudentRequest
import rs.tapizlms.sdk.generated.models.SubjectEnrollStudentsBulk200Response
import rs.tapizlms.sdk.generated.models.SubjectEnrollStudentsBulkRequest
import rs.tapizlms.sdk.generated.models.SubjectGetAvailableStudents200Response
import rs.tapizlms.sdk.generated.models.SubjectGetMy200ResponseInner
import rs.tapizlms.sdk.generated.models.SubjectGetStudents200ResponseInner
import rs.tapizlms.sdk.generated.models.SubjectRegenerateEnrollCode200Response
import rs.tapizlms.sdk.generated.models.SubjectUpdateRequest

interface SubjectsApi {
    /**
     * PATCH subjects/{id}/activate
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
     * @param id 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("subjects/{id}/activate")
    suspend fun subjectActivate(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE subjects/{id}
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
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("subjects/{id}")
    suspend fun subjectDeactivate(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * POST subjects/enroll-by-code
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
     * @param subjectEnrollByCodeRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @POST("subjects/enroll-by-code")
    suspend fun subjectEnrollByCode(@Body subjectEnrollByCodeRequest: SubjectEnrollByCodeRequest): Response<NotificationMarkAllRead200Response>

    /**
     * POST subjects/{id}/enroll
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
     * @param id 
     * @param subjectEnrollStudentRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @POST("subjects/{id}/enroll")
    suspend fun subjectEnrollStudent(@Path("id") id: kotlin.Int, @Body subjectEnrollStudentRequest: SubjectEnrollStudentRequest): Response<NotificationMarkAllRead200Response>

    /**
     * POST subjects/{id}/enroll-bulk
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
     * @param subjectEnrollStudentsBulkRequest 
     * @return [SubjectEnrollStudentsBulk200Response]
     */
    @POST("subjects/{id}/enroll-bulk")
    suspend fun subjectEnrollStudentsBulk(@Path("id") id: kotlin.Int, @Body subjectEnrollStudentsBulkRequest: SubjectEnrollStudentsBulkRequest): Response<SubjectEnrollStudentsBulk200Response>

    /**
     * GET subjects/{subjectId}/available-students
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
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 10)
     * @param smer  (optional)
     * @param enrollmentYear  (optional)
     * @param search  (optional)
     * @return [SubjectGetAvailableStudents200Response]
     */
    @GET("subjects/{subjectId}/available-students")
    suspend fun subjectGetAvailableStudents(@Path("subjectId") subjectId: kotlin.Int, @Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 10, @Query("smer") smer: kotlin.String? = null, @Query("enrollmentYear") enrollmentYear: kotlin.Int? = null, @Query("search") search: kotlin.String? = null): Response<SubjectGetAvailableStudents200Response>

    /**
     * GET subjects/browsable
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<SubjectGetMy200ResponseInner>]
     */
    @GET("subjects/browsable")
    suspend fun subjectGetBrowsable(): Response<kotlin.collections.List<SubjectGetMy200ResponseInner>>

    /**
     * GET subjects/enrolled
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<SubjectGetMy200ResponseInner>]
     */
    @GET("subjects/enrolled")
    suspend fun subjectGetEnrolled(): Response<kotlin.collections.List<SubjectGetMy200ResponseInner>>

    /**
     * GET subjects/my
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<SubjectGetMy200ResponseInner>]
     */
    @GET("subjects/my")
    suspend fun subjectGetMy(): Response<kotlin.collections.List<SubjectGetMy200ResponseInner>>

    /**
     * GET subjects/my/inactive
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<SubjectGetMy200ResponseInner>]
     */
    @GET("subjects/my/inactive")
    suspend fun subjectGetMyInactive(): Response<kotlin.collections.List<SubjectGetMy200ResponseInner>>

    /**
     * GET subjects/{id}/students
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [kotlin.collections.List<SubjectGetStudents200ResponseInner>]
     */
    @GET("subjects/{id}/students")
    suspend fun subjectGetStudents(@Path("id") id: kotlin.Int): Response<kotlin.collections.List<SubjectGetStudents200ResponseInner>>

    /**
     * POST subjects/{id}/enroll-code
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @return [SubjectRegenerateEnrollCode200Response]
     */
    @POST("subjects/{id}/enroll-code")
    suspend fun subjectRegenerateEnrollCode(@Path("id") id: kotlin.Int): Response<SubjectRegenerateEnrollCode200Response>

    /**
     * POST subjects/{id}/self-enroll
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
     * @param id 
     * @return [NotificationMarkAllRead200Response]
     */
    @POST("subjects/{id}/self-enroll")
    suspend fun subjectSelfEnroll(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE subjects/{id}/enroll/{studentId}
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
     * @param studentId 
     * @return [NotificationMarkAllRead200Response]
     */
    @DELETE("subjects/{id}/enroll/{studentId}")
    suspend fun subjectUnenrollStudent(@Path("id") id: kotlin.Int, @Path("studentId") studentId: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH subjects/{id}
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
     * @param id 
     * @param subjectUpdateRequest 
     * @return [SubjectGetMy200ResponseInner]
     */
    @PATCH("subjects/{id}")
    suspend fun subjectUpdate(@Path("id") id: kotlin.Int, @Body subjectUpdateRequest: SubjectUpdateRequest): Response<SubjectGetMy200ResponseInner>

}
