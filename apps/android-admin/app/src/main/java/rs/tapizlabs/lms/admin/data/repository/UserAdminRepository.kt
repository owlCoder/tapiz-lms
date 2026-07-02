package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.AdminUserApi
import rs.tapizlms.sdk.generated.models.AdminUserCreateManagerRequest
import rs.tapizlms.sdk.generated.models.AdminUserGetAssistant200Response
import rs.tapizlms.sdk.generated.models.AdminUserListAssistants200Response
import rs.tapizlms.sdk.generated.models.AdminUserListManagers200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminUserListStudents200Response
import rs.tapizlms.sdk.generated.models.AdminUserResetManagerPassword200Response
import rs.tapizlms.sdk.generated.models.AdminUserUpdateAssistantInstitutionRequest
import rs.tapizlms.sdk.generated.models.AdminUserUpdateManagerRequest
import rs.tapizlms.sdk.generated.models.AdminUserUpdateStudentFacultyRequest
import rs.tapizlms.sdk.generated.models.MaintenanceStop200Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Wraps [AdminUserApi]'s assistant/student/manager CRUD. Note the activate
 * endpoints share the generated `MaintenanceStop200Response` shape (`{isActive:
 * Boolean}`) as their request body — an artifact of the OpenAPI codegen
 * de-duping identical inline schemas, not an actual maintenance dependency.
 */
@Singleton
class UserAdminRepository @Inject constructor(
    private val api: AdminUserApi,
) {
    // Assistants
    suspend fun listAssistants(
        page: Int = 1,
        limit: Int = 10,
        search: String? = null,
        universityId: Int? = null,
        facultyId: Int? = null,
    ): Outcome<AdminUserListAssistants200Response> = apiCall {
        requireNotNull(api.adminUserListAssistants(page, limit, search, universityId, facultyId).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun getAssistant(id: Int): Outcome<AdminUserGetAssistant200Response> = apiCall {
        requireNotNull(api.adminUserGetAssistant(id).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun updateAssistantInstitution(
        id: Int,
        universityId: Int?,
        facultyId: Int?,
        departmentId: Int?,
        chairId: Int?,
    ): Outcome<Unit> = apiCall {
        api.adminUserUpdateAssistantInstitution(
            id,
            AdminUserUpdateAssistantInstitutionRequest(universityId, facultyId, departmentId, chairId),
        )
    }.toUnit()

    suspend fun activateAssistant(id: Int, isActive: Boolean): Outcome<Unit> = apiCall {
        api.adminUserActivateAssistant(id, MaintenanceStop200Response(isActive = isActive))
    }.toUnit()

    // Students
    suspend fun listStudents(
        page: Int = 1,
        limit: Int = 10,
        search: String? = null,
        universityId: Int? = null,
        facultyId: Int? = null,
        smer: String? = null,
    ): Outcome<AdminUserListStudents200Response> = apiCall {
        requireNotNull(api.adminUserListStudents(page, limit, search, universityId, facultyId, smer).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun activateStudent(id: Int, isActive: Boolean): Outcome<Unit> = apiCall {
        api.adminUserActivateStudent(id, MaintenanceStop200Response(isActive = isActive))
    }.toUnit()

    suspend fun updateStudentFaculty(id: Int, universityId: Int?, facultyId: Int?): Outcome<Unit> = apiCall {
        api.adminUserUpdateStudentFaculty(id, AdminUserUpdateStudentFacultyRequest(universityId, facultyId))
    }.toUnit()

    // Managers
    suspend fun listManagers(): Outcome<List<AdminUserListManagers200ResponseInner>> = apiCall {
        api.adminUserListManagers().body().orEmpty()
    }

    suspend fun getManagersByFaculty(facultyId: Int): Outcome<List<AdminUserListManagers200ResponseInner>> = apiCall {
        api.adminUserGetManagersByFaculty(facultyId).body().orEmpty()
    }

    suspend fun createManager(facultyId: Int, email: String, firstName: String, lastName: String, password: String): Outcome<AdminUserListManagers200ResponseInner> = apiCall {
        requireNotNull(api.adminUserCreateManager(AdminUserCreateManagerRequest(facultyId, email, firstName, lastName, password)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun updateManager(id: Int, firstName: String?, lastName: String?, email: String?, isActive: Boolean?): Outcome<Unit> = apiCall {
        api.adminUserUpdateManager(id, AdminUserUpdateManagerRequest(firstName, lastName, email, isActive))
    }.toUnit()

    suspend fun activateManager(id: Int, isActive: Boolean): Outcome<Unit> = apiCall {
        api.adminUserActivateManager(id, MaintenanceStop200Response(isActive = isActive))
    }.toUnit()

    suspend fun resetManagerPassword(id: Int): Outcome<AdminUserResetManagerPassword200Response> = apiCall {
        requireNotNull(api.adminUserResetManagerPassword(id).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun deleteManager(id: Int): Outcome<Unit> = apiCall {
        api.adminUserDeleteManager(id)
    }.toUnit()
}
