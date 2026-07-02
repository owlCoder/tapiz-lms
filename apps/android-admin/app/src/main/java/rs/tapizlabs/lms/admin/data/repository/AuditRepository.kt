package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.AuditApi
import rs.tapizlms.sdk.generated.models.AuditGetAll200Response
import javax.inject.Inject
import javax.inject.Singleton

/** Wraps [AuditApi] — super_admin only audit log. */
@Singleton
class AuditRepository @Inject constructor(
    private val api: AuditApi,
) {
    suspend fun getAll(
        page: Int = 1,
        limit: Int = 50,
        action: AuditApi.ActionAuditGetAll? = null,
        universityId: Int? = null,
        facultyId: Int? = null,
    ): Outcome<AuditGetAll200Response> = apiCall {
        requireNotNull(api.auditGetAll(page, limit, action, universityId, facultyId).body()) { "Prazan odgovor sa servera." }
    }
}
