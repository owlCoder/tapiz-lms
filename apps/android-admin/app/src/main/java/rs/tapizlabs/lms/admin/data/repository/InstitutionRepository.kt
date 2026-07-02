package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.AdminApi
import rs.tapizlms.sdk.generated.apis.AdminUserApi
import rs.tapizlms.sdk.generated.models.AdminInstitutionCreateChairRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionCreateDepartmentRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionListChairsByDepartment200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminInstitutionListDepartmentsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminInstitutionUpdateChairRequest
import rs.tapizlms.sdk.generated.models.AdminInstitutionUpdateDepartmentRequest
import rs.tapizlms.sdk.generated.models.AdminUserCreateUniversityRequest
import rs.tapizlms.sdk.generated.models.AdminUserUpdateUniversityRequest
import rs.tapizlms.sdk.generated.models.AdminUserUploadFacultyLogoRequest
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Institutions domain repository. Per the confirmed backend split:
 * universities and faculties (top-level CRUD + faculty logo) go through
 * [AdminUserApi] (`admin` routes) while departments and chairs go through
 * [AdminApi] (`institutions/admin` — the adminInstitution domain). Faculty
 * create is exposed only under `institutions/admin/faculties` (adminInstitution),
 * there is no `admin/faculties` POST — so faculty create goes through [AdminApi]
 * even though faculty read/update/delete/logo go through [AdminUserApi].
 */
@Singleton
class InstitutionRepository @Inject constructor(
    private val userApi: AdminUserApi,
    private val institutionApi: AdminApi,
) {
    // Universities (AdminUserApi)
    suspend fun listUniversities(): Outcome<List<InstitutionListUniversities200ResponseInner>> = apiCall {
        userApi.adminUserListUniversities().body().orEmpty()
    }

    suspend fun createUniversity(name: String, shortName: String, city: String?): Outcome<InstitutionListUniversities200ResponseInner> = apiCall {
        requireNotNull(userApi.adminUserCreateUniversity(AdminUserCreateUniversityRequest(name = name, shortName = shortName, city = city)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun updateUniversity(id: Int, name: String?, shortName: String?, city: String?, isActive: Boolean?): Outcome<InstitutionListUniversities200ResponseInner> = apiCall {
        requireNotNull(
            userApi.adminUserUpdateUniversity(
                id,
                AdminUserUpdateUniversityRequest(name = name, shortName = shortName, city = city, isActive = isActive),
            ).body(),
        ) { "Prazan odgovor sa servera." }
    }

    suspend fun deleteUniversity(id: Int): Outcome<Unit> = apiCall {
        userApi.adminUserDeleteUniversity(id)
    }.toUnit()

    // Faculties (AdminUserApi for read/update/delete/logo; AdminApi for create — see class doc)
    suspend fun listFaculties(universityId: Int): Outcome<List<InstitutionListFacultiesByUniversity200ResponseInner>> = apiCall {
        userApi.adminUserListFaculties(universityId).body().orEmpty()
    }

    suspend fun createFaculty(universityId: Int, name: String, shortName: String, city: String?): Outcome<InstitutionListFacultiesByUniversity200ResponseInner> = apiCall {
        requireNotNull(
            institutionApi.adminInstitutionCreateFaculty(
                rs.tapizlms.sdk.generated.models.AdminInstitutionCreateFacultyRequest(
                    universityId = universityId,
                    name = name,
                    shortName = shortName,
                    city = city,
                ),
            ).body(),
        ) { "Prazan odgovor sa servera." }
    }

    suspend fun deleteFaculty(id: Int): Outcome<Unit> = apiCall {
        institutionApi.adminInstitutionDeleteFaculty(id)
    }.toUnit()

    suspend fun uploadFacultyLogo(id: Int, logoBase64: String): Outcome<InstitutionListFacultiesByUniversity200ResponseInner> = apiCall {
        requireNotNull(userApi.adminUserUploadFacultyLogo(id, AdminUserUploadFacultyLogoRequest(logoBase64 = logoBase64)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun deleteFacultyLogo(id: Int): Outcome<InstitutionListFacultiesByUniversity200ResponseInner> = apiCall {
        requireNotNull(userApi.adminUserDeleteFacultyLogo(id).body()) { "Prazan odgovor sa servera." }
    }

    // Departments (AdminApi)
    suspend fun listDepartments(facultyId: Int): Outcome<List<AdminInstitutionListDepartmentsByFaculty200ResponseInner>> = apiCall {
        institutionApi.adminInstitutionListDepartmentsByFaculty(facultyId).body().orEmpty()
    }

    suspend fun createDepartment(facultyId: Int, name: String, shortName: String?): Outcome<AdminInstitutionListDepartmentsByFaculty200ResponseInner> = apiCall {
        requireNotNull(institutionApi.adminInstitutionCreateDepartment(AdminInstitutionCreateDepartmentRequest(facultyId = facultyId, name = name, shortName = shortName)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun updateDepartment(id: Int, name: String?, shortName: String?, isActive: Boolean?): Outcome<AdminInstitutionListDepartmentsByFaculty200ResponseInner> = apiCall {
        requireNotNull(
            institutionApi.adminInstitutionUpdateDepartment(
                id,
                AdminInstitutionUpdateDepartmentRequest(name = name, shortName = shortName, isActive = isActive),
            ).body(),
        ) { "Prazan odgovor sa servera." }
    }

    suspend fun deleteDepartment(id: Int): Outcome<Unit> = apiCall {
        institutionApi.adminInstitutionDeleteDepartment(id)
    }.toUnit()

    // Chairs (AdminApi)
    suspend fun listChairs(departmentId: Int): Outcome<List<AdminInstitutionListChairsByDepartment200ResponseInner>> = apiCall {
        institutionApi.adminInstitutionListChairsByDepartment(departmentId).body().orEmpty()
    }

    suspend fun createChair(departmentId: Int, name: String, shortName: String?): Outcome<AdminInstitutionListChairsByDepartment200ResponseInner> = apiCall {
        requireNotNull(institutionApi.adminInstitutionCreateChair(AdminInstitutionCreateChairRequest(departmentId = departmentId, name = name, shortName = shortName)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun updateChair(id: Int, name: String?, shortName: String?, isActive: Boolean?): Outcome<AdminInstitutionListChairsByDepartment200ResponseInner> = apiCall {
        requireNotNull(
            institutionApi.adminInstitutionUpdateChair(
                id,
                AdminInstitutionUpdateChairRequest(name = name, shortName = shortName, isActive = isActive),
            ).body(),
        ) { "Prazan odgovor sa servera." }
    }

    suspend fun deleteChair(id: Int): Outcome<Unit> = apiCall {
        institutionApi.adminInstitutionDeleteChair(id)
    }.toUnit()
}
