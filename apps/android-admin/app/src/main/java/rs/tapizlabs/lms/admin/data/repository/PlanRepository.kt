package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.PlanAdminApi
import rs.tapizlms.sdk.generated.models.PlanAdminCreateRequest
import rs.tapizlms.sdk.generated.models.PlanAdminList200ResponseInner
import rs.tapizlms.sdk.generated.models.PlanAdminUpdateRequest
import javax.inject.Inject
import javax.inject.Singleton

/** Wraps [PlanAdminApi] — plan definitions domain. */
@Singleton
class PlanRepository @Inject constructor(
    private val api: PlanAdminApi,
) {
    suspend fun list(): Outcome<List<PlanAdminList200ResponseInner>> = apiCall {
        api.planAdminList().body().orEmpty()
    }

    suspend fun get(id: Int): Outcome<PlanAdminList200ResponseInner> = apiCall {
        requireNotNull(api.planAdminGet(id).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun create(body: PlanAdminCreateRequest): Outcome<PlanAdminList200ResponseInner> = apiCall {
        requireNotNull(api.planAdminCreate(body).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun update(id: Int, body: PlanAdminUpdateRequest): Outcome<PlanAdminList200ResponseInner> = apiCall {
        requireNotNull(api.planAdminUpdate(id, body).body()) { "Prazan odgovor sa servera." }
    }
}
