package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlms.sdk.generated.models.BillingAnalytics200Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Single-shot holder for the billing-analytics fetch [rs.tapizlabs.lms.admin.ui.navigation.RootViewModel]
 * performs during cold-start priming, so [rs.tapizlabs.lms.admin.ui.dashboard.DashboardViewModel]'s first
 * load can consume it instead of re-fetching. Deliberately NOT a TTL cache — [BillingRepository] stays
 * cache-free by design; this only bridges one already-finished fetch from priming to the dashboard's
 * first `load()`, and clears itself the instant it's read so it can never serve stale data later.
 */
@Singleton
class PrimedAnalyticsHolder @Inject constructor() {
    @Volatile
    private var value: BillingAnalytics200Response? = null

    fun set(data: BillingAnalytics200Response) {
        value = data
    }

    /** Returns the primed value exactly once; every call after the first returns null. */
    fun consume(): BillingAnalytics200Response? {
        val v = value
        value = null
        return v
    }
}
