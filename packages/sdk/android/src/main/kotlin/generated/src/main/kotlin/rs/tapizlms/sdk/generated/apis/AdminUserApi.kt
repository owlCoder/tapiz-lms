package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AdminUserActivateManagerRequest
import rs.tapizlms.sdk.generated.models.AdminUserCreateManagerRequest
import rs.tapizlms.sdk.generated.models.AdminUserCreateUniversityRequest
import rs.tapizlms.sdk.generated.models.AdminUserGetAssistant200Response
import rs.tapizlms.sdk.generated.models.AdminUserGetUniversity200Response
import rs.tapizlms.sdk.generated.models.AdminUserListAssistants200Response
import rs.tapizlms.sdk.generated.models.AdminUserListManagers200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminUserListStudents200Response
import rs.tapizlms.sdk.generated.models.AdminUserResetManagerPassword200Response
import rs.tapizlms.sdk.generated.models.AdminUserUpdateAssistantInstitutionRequest
import rs.tapizlms.sdk.generated.models.AdminUserUpdateManagerRequest
import rs.tapizlms.sdk.generated.models.AdminUserUpdateStudentFacultyRequest
import rs.tapizlms.sdk.generated.models.AdminUserUpdateUniversityRequest
import rs.tapizlms.sdk.generated.models.AdminUserUploadFacultyLogoRequest
import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response

interface AdminUserApi {
    /**
     * PATCH admin/assistants/{id}/activate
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
     * @param adminUserActivateManagerRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("admin/assistants/{id}/activate")
    suspend fun adminUserActivateAssistant(@Path("id") id: kotlin.Int, @Body adminUserActivateManagerRequest: AdminUserActivateManagerRequest): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH admin/faculty-managers/{id}/activate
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
     * @param adminUserActivateManagerRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("admin/faculty-managers/{id}/activate")
    suspend fun adminUserActivateManager(@Path("id") id: kotlin.Int, @Body adminUserActivateManagerRequest: AdminUserActivateManagerRequest): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH admin/students/{id}/activate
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
     * @param adminUserActivateManagerRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("admin/students/{id}/activate")
    suspend fun adminUserActivateStudent(@Path("id") id: kotlin.Int, @Body adminUserActivateManagerRequest: AdminUserActivateManagerRequest): Response<NotificationMarkAllRead200Response>

    /**
     * POST admin/faculty-managers
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param adminUserCreateManagerRequest 
     * @return [AdminUserListManagers200ResponseInner]
     */
    @POST("admin/faculty-managers")
    suspend fun adminUserCreateManager(@Body adminUserCreateManagerRequest: AdminUserCreateManagerRequest): Response<AdminUserListManagers200ResponseInner>

    /**
     * POST admin/universities
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param adminUserCreateUniversityRequest 
     * @return [InstitutionListUniversities200ResponseInner]
     */
    @POST("admin/universities")
    suspend fun adminUserCreateUniversity(@Body adminUserCreateUniversityRequest: AdminUserCreateUniversityRequest): Response<InstitutionListUniversities200ResponseInner>

    /**
     * DELETE admin/faculties/{id}/logo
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
     * @return [InstitutionListFacultiesByUniversity200ResponseInner]
     */
    @DELETE("admin/faculties/{id}/logo")
    suspend fun adminUserDeleteFacultyLogo(@Path("id") id: kotlin.Int): Response<InstitutionListFacultiesByUniversity200ResponseInner>

    /**
     * DELETE admin/faculty-managers/{id}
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
    @DELETE("admin/faculty-managers/{id}")
    suspend fun adminUserDeleteManager(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE admin/universities/{id}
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
    @DELETE("admin/universities/{id}")
    suspend fun adminUserDeleteUniversity(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET admin/assistants/{id}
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
     * @return [AdminUserGetAssistant200Response]
     */
    @GET("admin/assistants/{id}")
    suspend fun adminUserGetAssistant(@Path("id") id: kotlin.Int): Response<AdminUserGetAssistant200Response>

    /**
     * GET admin/faculties/{facId}/managers
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param facId 
     * @return [kotlin.collections.List<AdminUserListManagers200ResponseInner>]
     */
    @GET("admin/faculties/{facId}/managers")
    suspend fun adminUserGetManagersByFaculty(@Path("facId") facId: kotlin.Int): Response<kotlin.collections.List<AdminUserListManagers200ResponseInner>>

    /**
     * GET admin/universities/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [AdminUserGetUniversity200Response]
     */
    @GET("admin/universities/{id}")
    suspend fun adminUserGetUniversity(@Path("id") id: kotlin.Int): Response<AdminUserGetUniversity200Response>

    /**
     * GET admin/assistants
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 10)
     * @param search  (optional)
     * @param universityId  (optional)
     * @param facultyId  (optional)
     * @return [AdminUserListAssistants200Response]
     */
    @GET("admin/assistants")
    suspend fun adminUserListAssistants(@Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 10, @Query("search") search: kotlin.String? = null, @Query("universityId") universityId: kotlin.Int? = null, @Query("facultyId") facultyId: kotlin.Int? = null): Response<AdminUserListAssistants200Response>

    /**
     * GET admin/faculties
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param universityId 
     * @return [kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner>]
     */
    @GET("admin/faculties")
    suspend fun adminUserListFaculties(@Query("universityId") universityId: kotlin.Int): Response<kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner>>

    /**
     * GET admin/faculty-managers
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<AdminUserListManagers200ResponseInner>]
     */
    @GET("admin/faculty-managers")
    suspend fun adminUserListManagers(): Response<kotlin.collections.List<AdminUserListManagers200ResponseInner>>

    /**
     * GET admin/students
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 10)
     * @param search  (optional)
     * @param universityId  (optional)
     * @param facultyId  (optional)
     * @param smer  (optional)
     * @return [AdminUserListStudents200Response]
     */
    @GET("admin/students")
    suspend fun adminUserListStudents(@Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 10, @Query("search") search: kotlin.String? = null, @Query("universityId") universityId: kotlin.Int? = null, @Query("facultyId") facultyId: kotlin.Int? = null, @Query("smer") smer: kotlin.String? = null): Response<AdminUserListStudents200Response>

    /**
     * GET admin/universities
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<InstitutionListUniversities200ResponseInner>]
     */
    @GET("admin/universities")
    suspend fun adminUserListUniversities(): Response<kotlin.collections.List<InstitutionListUniversities200ResponseInner>>

    /**
     * POST admin/faculty-managers/{id}/reset-password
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
     * @return [AdminUserResetManagerPassword200Response]
     */
    @POST("admin/faculty-managers/{id}/reset-password")
    suspend fun adminUserResetManagerPassword(@Path("id") id: kotlin.Int): Response<AdminUserResetManagerPassword200Response>

    /**
     * PATCH admin/assistants/{id}/institution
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
     * @param adminUserUpdateAssistantInstitutionRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("admin/assistants/{id}/institution")
    suspend fun adminUserUpdateAssistantInstitution(@Path("id") id: kotlin.Int, @Body adminUserUpdateAssistantInstitutionRequest: AdminUserUpdateAssistantInstitutionRequest): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH admin/faculty-managers/{id}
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
     * @param adminUserUpdateManagerRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("admin/faculty-managers/{id}")
    suspend fun adminUserUpdateManager(@Path("id") id: kotlin.Int, @Body adminUserUpdateManagerRequest: AdminUserUpdateManagerRequest): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH admin/students/{id}/faculty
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
     * @param adminUserUpdateStudentFacultyRequest 
     * @return [NotificationMarkAllRead200Response]
     */
    @PATCH("admin/students/{id}/faculty")
    suspend fun adminUserUpdateStudentFaculty(@Path("id") id: kotlin.Int, @Body adminUserUpdateStudentFacultyRequest: AdminUserUpdateStudentFacultyRequest): Response<NotificationMarkAllRead200Response>

    /**
     * PATCH admin/universities/{id}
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
     * @param adminUserUpdateUniversityRequest 
     * @return [InstitutionListUniversities200ResponseInner]
     */
    @PATCH("admin/universities/{id}")
    suspend fun adminUserUpdateUniversity(@Path("id") id: kotlin.Int, @Body adminUserUpdateUniversityRequest: AdminUserUpdateUniversityRequest): Response<InstitutionListUniversities200ResponseInner>

    /**
     * POST admin/faculties/{id}/logo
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
     * @param adminUserUploadFacultyLogoRequest 
     * @return [InstitutionListFacultiesByUniversity200ResponseInner]
     */
    @POST("admin/faculties/{id}/logo")
    suspend fun adminUserUploadFacultyLogo(@Path("id") id: kotlin.Int, @Body adminUserUploadFacultyLogoRequest: AdminUserUploadFacultyLogoRequest): Response<InstitutionListFacultiesByUniversity200ResponseInner>

}
