package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.LicenseAdminApi
import rs.tapizlms.sdk.generated.models.LicenseAdminActivateRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminExtendRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminIssue201Response
import rs.tapizlms.sdk.generated.models.LicenseAdminIssueRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner
import rs.tapizlms.sdk.generated.models.LicenseAdminRevokeRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminSendRequest
import javax.inject.Inject
import javax.inject.Singleton

/** Wraps [LicenseAdminApi] — admin licenses domain (issue/send/revoke/deactivate/reactivate/extend/upgrade). */
@Singleton
class LicenseRepository @Inject constructor(
    private val api: LicenseAdminApi,
) {
    suspend fun list(
        status: LicenseAdminApi.StatusLicenseAdminList? = null,
        plan: LicenseAdminApi.PlanLicenseAdminList? = null,
        isTrial: Boolean? = null,
        search: String? = null,
    ): Outcome<List<LicenseAdminList200ResponseInner>> = apiCall {
        api.licenseAdminList(status, plan, isTrial, search).body().orEmpty()
    }

    suspend fun get(id: Int): Outcome<LicenseAdminList200ResponseInner> = apiCall {
        requireNotNull(api.licenseAdminGet(id).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun issue(body: LicenseAdminIssueRequest): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminIssue(body).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun activate(body: LicenseAdminActivateRequest): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminActivate(body).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun send(id: Int, to: String?): Outcome<Unit> = apiCall {
        api.licenseAdminSend(id, LicenseAdminSendRequest(to = to))
    }.toUnit()

    suspend fun revoke(id: Int, reason: String?): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminRevoke(id, LicenseAdminRevokeRequest(reason = reason)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun deactivate(id: Int): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminDeactivate(id).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun reactivate(id: Int): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminReactivate(id).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun extend(id: Int, addDays: Int?, expiresAt: java.time.OffsetDateTime?): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminExtend(id, LicenseAdminExtendRequest(expiresAt = expiresAt, addDays = addDays)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun upgrade(id: Int, body: LicenseAdminIssueRequest): Outcome<LicenseAdminIssue201Response> = apiCall {
        requireNotNull(api.licenseAdminUpgrade(id, body).body()) { "Prazan odgovor sa servera." }
    }
}
