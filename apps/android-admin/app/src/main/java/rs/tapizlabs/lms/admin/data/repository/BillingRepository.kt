package rs.tapizlabs.lms.admin.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.BillingApi
import rs.tapizlms.sdk.generated.models.BillingAnalytics200Response
import rs.tapizlms.sdk.generated.models.BillingCreateDraft201Response
import rs.tapizlms.sdk.generated.models.BillingCreateDraftRequest
import rs.tapizlms.sdk.generated.models.BillingGet200Response
import rs.tapizlms.sdk.generated.models.BillingList200ResponseInner
import rs.tapizlms.sdk.generated.models.BillingMarkPaidRequest
import rs.tapizlms.sdk.generated.models.BillingVoidRequest
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Wraps the generated [BillingApi] client in [Outcome]s. No caching for this
 * first pass (billing data changes often enough — draft edits, issuing,
 * marking paid — that a TTL cache would mostly just add invalidation
 * bookkeeping); implements [ClearableCache] as a no-op so it still enrolls
 * cleanly if a cache is added later.
 */
@Singleton
class BillingRepository @Inject constructor(
    private val api: BillingApi,
) : ClearableCache {

    suspend fun getAnalytics(months: Int = 12): Outcome<BillingAnalytics200Response> = apiCall {
        val response = api.billingAnalytics(months)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun list(
        status: BillingApi.StatusBillingList? = null,
        licenseId: Int? = null,
        boundType: BillingApi.BoundTypeBillingList? = null,
        boundId: Int? = null,
        year: Int? = null,
        search: String? = null,
    ): Outcome<List<BillingList200ResponseInner>> = apiCall {
        val response = api.billingList(status, licenseId, boundType, boundId, year, search)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun get(id: Int): Outcome<BillingGet200Response> = apiCall {
        val response = api.billingGet(id)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun createDraft(body: BillingCreateDraftRequest): Outcome<BillingCreateDraft201Response> = apiCall {
        val response = api.billingCreateDraft(body)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun updateDraft(id: Int, body: BillingCreateDraftRequest): Outcome<BillingCreateDraft201Response> = apiCall {
        val response = api.billingUpdateDraft(id, body)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun issue(id: Int): Outcome<BillingCreateDraft201Response> = apiCall {
        val response = api.billingIssue(id)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun markPaid(id: Int, body: BillingMarkPaidRequest): Outcome<BillingCreateDraft201Response> = apiCall {
        val response = api.billingMarkPaid(id, body)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun void(id: Int, body: BillingVoidRequest): Outcome<BillingCreateDraft201Response> = apiCall {
        val response = api.billingVoid(id, body)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    suspend fun regeneratePdf(id: Int): Outcome<BillingList200ResponseInner> = apiCall {
        val response = api.billingRegeneratePdf(id)
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }

    override suspend fun clearCache() {
        // No local cache to drop yet.
    }
}
