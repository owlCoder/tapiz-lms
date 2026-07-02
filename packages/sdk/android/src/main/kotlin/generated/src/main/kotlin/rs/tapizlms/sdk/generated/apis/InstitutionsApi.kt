package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AdminInstitutionCreateChairRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionCreateDepartmentRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionCreateFacultyRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionCreateUniversityRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionListChairsByDepartment200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminInstitutionListDepartmentsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminInstitutionUpdateChairRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionUpdateDepartmentRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionUpdateFacultyRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionUpdateUniversityRequest
import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListStudyProgramsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import rs.tapizlms.sdk.generated.models.NotificationMarkAllRead200Response

interface InstitutionsApi {
    /**
     * POST institutions/admin/chairs
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param adminInstitutionCreateChairRequest 
     * @return [AdminInstitutionListChairsByDepartment200ResponseInner]
     */
    @POST("institutions/admin/chairs")
    suspend fun adminInstitutionCreateChair(@Body adminInstitutionCreateChairRequest: AdminInstitutionCreateChairRequest): Response<AdminInstitutionListChairsByDepartment200ResponseInner>

    /**
     * POST institutions/admin/departments
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param adminInstitutionCreateDepartmentRequest 
     * @return [AdminInstitutionListDepartmentsByFaculty200ResponseInner]
     */
    @POST("institutions/admin/departments")
    suspend fun adminInstitutionCreateDepartment(@Body adminInstitutionCreateDepartmentRequest: AdminInstitutionCreateDepartmentRequest): Response<AdminInstitutionListDepartmentsByFaculty200ResponseInner>

    /**
     * POST institutions/admin/faculties
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param adminInstitutionCreateFacultyRequest 
     * @return [InstitutionListFacultiesByUniversity200ResponseInner]
     */
    @POST("institutions/admin/faculties")
    suspend fun adminInstitutionCreateFaculty(@Body adminInstitutionCreateFacultyRequest: AdminInstitutionCreateFacultyRequest): Response<InstitutionListFacultiesByUniversity200ResponseInner>

    /**
     * POST institutions/admin/universities
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param adminInstitutionCreateUniversityRequest 
     * @return [InstitutionListUniversities200ResponseInner]
     */
    @POST("institutions/admin/universities")
    suspend fun adminInstitutionCreateUniversity(@Body adminInstitutionCreateUniversityRequest: AdminInstitutionCreateUniversityRequest): Response<InstitutionListUniversities200ResponseInner>

    /**
     * DELETE institutions/admin/chairs/{id}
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
    @DELETE("institutions/admin/chairs/{id}")
    suspend fun adminInstitutionDeleteChair(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE institutions/admin/departments/{id}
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
    @DELETE("institutions/admin/departments/{id}")
    suspend fun adminInstitutionDeleteDepartment(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE institutions/admin/faculties/{id}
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
    @DELETE("institutions/admin/faculties/{id}")
    suspend fun adminInstitutionDeleteFaculty(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * DELETE institutions/admin/universities/{id}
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
    @DELETE("institutions/admin/universities/{id}")
    suspend fun adminInstitutionDeleteUniversity(@Path("id") id: kotlin.Int): Response<NotificationMarkAllRead200Response>

    /**
     * GET institutions/admin/departments/{deptId}/chairs
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param deptId 
     * @return [kotlin.collections.List<AdminInstitutionListChairsByDepartment200ResponseInner>]
     */
    @GET("institutions/admin/departments/{deptId}/chairs")
    suspend fun adminInstitutionListChairsByDepartment(@Path("deptId") deptId: kotlin.Int): Response<kotlin.collections.List<AdminInstitutionListChairsByDepartment200ResponseInner>>

    /**
     * GET institutions/admin/faculties/{facId}/departments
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
     * @return [kotlin.collections.List<AdminInstitutionListDepartmentsByFaculty200ResponseInner>]
     */
    @GET("institutions/admin/faculties/{facId}/departments")
    suspend fun adminInstitutionListDepartmentsByFaculty(@Path("facId") facId: kotlin.Int): Response<kotlin.collections.List<AdminInstitutionListDepartmentsByFaculty200ResponseInner>>

    /**
     * PATCH institutions/admin/faculties/{id}/license
     * 
     * 
     * Responses:
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 410: Error
     *
     * @param id 
     * @return [Unit]
     */
    @PATCH("institutions/admin/faculties/{id}/license")
    suspend fun adminInstitutionSetFacultyLicense(@Path("id") id: kotlin.Int): Response<Unit>

    /**
     * PATCH institutions/admin/universities/{id}/license
     * 
     * 
     * Responses:
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 410: Error
     *
     * @param id 
     * @return [Unit]
     */
    @PATCH("institutions/admin/universities/{id}/license")
    suspend fun adminInstitutionSetUniversityLicense(@Path("id") id: kotlin.Int): Response<Unit>

    /**
     * PATCH institutions/admin/chairs/{id}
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
     * @param adminInstitutionUpdateChairRequest 
     * @return [AdminInstitutionListChairsByDepartment200ResponseInner]
     */
    @PATCH("institutions/admin/chairs/{id}")
    suspend fun adminInstitutionUpdateChair(@Path("id") id: kotlin.Int, @Body adminInstitutionUpdateChairRequest: AdminInstitutionUpdateChairRequest): Response<AdminInstitutionListChairsByDepartment200ResponseInner>

    /**
     * PATCH institutions/admin/departments/{id}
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
     * @param adminInstitutionUpdateDepartmentRequest 
     * @return [AdminInstitutionListDepartmentsByFaculty200ResponseInner]
     */
    @PATCH("institutions/admin/departments/{id}")
    suspend fun adminInstitutionUpdateDepartment(@Path("id") id: kotlin.Int, @Body adminInstitutionUpdateDepartmentRequest: AdminInstitutionUpdateDepartmentRequest): Response<AdminInstitutionListDepartmentsByFaculty200ResponseInner>

    /**
     * PATCH institutions/admin/faculties/{id}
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
     * @param adminInstitutionUpdateFacultyRequest 
     * @return [InstitutionListFacultiesByUniversity200ResponseInner]
     */
    @PATCH("institutions/admin/faculties/{id}")
    suspend fun adminInstitutionUpdateFaculty(@Path("id") id: kotlin.Int, @Body adminInstitutionUpdateFacultyRequest: AdminInstitutionUpdateFacultyRequest): Response<InstitutionListFacultiesByUniversity200ResponseInner>

    /**
     * PATCH institutions/admin/universities/{id}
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
     * @param adminInstitutionUpdateUniversityRequest 
     * @return [InstitutionListUniversities200ResponseInner]
     */
    @PATCH("institutions/admin/universities/{id}")
    suspend fun adminInstitutionUpdateUniversity(@Path("id") id: kotlin.Int, @Body adminInstitutionUpdateUniversityRequest: AdminInstitutionUpdateUniversityRequest): Response<InstitutionListUniversities200ResponseInner>

    /**
     * GET institutions/universities/{univId}/faculties
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *
     * @param univId 
     * @return [kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner>]
     */
    @GET("institutions/universities/{univId}/faculties")
    suspend fun institutionListFacultiesByUniversity(@Path("univId") univId: kotlin.Int): Response<kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner>>

    /**
     * GET institutions/faculties/{facId}/study-programs
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 500: Error
     *
     * @param facId 
     * @return [kotlin.collections.List<InstitutionListStudyProgramsByFaculty200ResponseInner>]
     */
    @GET("institutions/faculties/{facId}/study-programs")
    suspend fun institutionListStudyProgramsByFaculty(@Path("facId") facId: kotlin.Int): Response<kotlin.collections.List<InstitutionListStudyProgramsByFaculty200ResponseInner>>

    /**
     * GET institutions/universities
     * 
     * 
     * Responses:
     *  - 200: Success
     *
     * @return [kotlin.collections.List<InstitutionListUniversities200ResponseInner>]
     */
    @GET("institutions/universities")
    suspend fun institutionListUniversities(): Response<kotlin.collections.List<InstitutionListUniversities200ResponseInner>>

}
