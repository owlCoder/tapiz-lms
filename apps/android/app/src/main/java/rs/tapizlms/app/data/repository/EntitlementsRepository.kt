package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.JwtClaims
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.local.TokenStore
import rs.tapizlms.app.data.model.EffectiveLicenseSnapshot
import rs.tapizlms.app.data.model.FALLBACK_PLAN_CATALOG
import rs.tapizlms.app.data.model.PlanCatalog
import rs.tapizlms.app.data.model.PlanLimits
import retrofit2.HttpException
import rs.tapizlms.sdk.generated.apis.LicenseApi
import rs.tapizlms.sdk.generated.apis.PlanApi
import java.security.MessageDigest
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Resolved feature entitlements for the current session — the Android twin of the
 * web `usePlan()` result. [hasFeature] is the single gate the UI consults.
 */
data class Entitlements(
    val plan: String,
    val features: Set<String>,
    val snapshot: EffectiveLicenseSnapshot?,
    /** Plan expiry from the JWT — fallback for the license card when the snapshot
     *  has none (web parity: `licenseSnapshot?.licenseExpiresAt ?? user.planExpiresAt`). */
    val planExpiresAt: String? = null,
) {
    fun hasFeature(key: String): Boolean = "*" in features || key in features

    companion object {
        /** Safe default before resolution / when everything fails. */
        val STARTER = Entitlements(
            plan = "starter",
            features = FALLBACK_PLAN_CATALOG.limits.getValue("starter").features.toSet(),
            snapshot = null,
        )
    }
}

/**
 * Resolves the effective plan + its feature set, mirroring web's `usePlan()`:
 *
 *   effectivePlan = licenseSnapshot.plan ?? jwt.plan ?? "starter"
 *
 * The license snapshot (`GET /licenses/current`, via the generated `:sdk-android`
 * `LicenseApi` — RouteContract Phase 10) is only fetched for bound, non-super-admin
 * users; the plan catalog (`GET /plans/catalog`, via the generated `:sdk-android`
 * `PlanApi` — RouteContract Phase 3) maps a plan to its features, falling back to
 * [FALLBACK_PLAN_CATALOG] when unreachable. Result is cached ~5min (like the
 * profile) and cleared on logout.
 */
@Singleton
class EntitlementsRepository @Inject constructor(
    private val licenseApi: LicenseApi,
    private val planApi: PlanApi,
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val catalogCache = TtlCache<String, PlanCatalog>(ttlMillis = 300_000)
    private val snapshotCache = TtlCache<String, EffectiveLicenseSnapshot?>(ttlMillis = 300_000)
    private val entitlementsCache = TtlCache<String, Entitlements>(ttlMillis = 300_000)

    suspend fun entitlements(): Outcome<Entitlements> {
        val token = tokenStore.current()
        return entitlementsCache.getOrLoad(sessionKey(token)) { resolve(token) }
    }

    /** Force a fresh resolve (e.g. after the license card refresh). */
    suspend fun refresh(): Outcome<Entitlements> {
        val token = tokenStore.current()
        catalogCache.invalidate("catalog")
        snapshotCache.invalidate(snapshotKey(token))
        entitlementsCache.invalidate(sessionKey(token))
        return entitlements()
    }

    private suspend fun resolve(token: String?): Outcome<Entitlements> {
        val claims = JwtClaims.decode(token)

        // The license snapshot is best-effort: a failure (incl. 400 for unbound
        // users) must not break gating — we just fall back to the JWT plan.
        val snapshot: EffectiveLicenseSnapshot? =
            if (claims.canResolveLicense) (loadSnapshot(token) as? Outcome.Success)?.data else null

        val catalog = (loadCatalog() as? Outcome.Success)?.data ?: FALLBACK_PLAN_CATALOG
        val plan = snapshot?.plan ?: claims.plan ?: "starter"
        val features = catalog.featuresFor(plan).toSet()

        return Outcome.Success(Entitlements(plan = plan, features = features, snapshot = snapshot, planExpiresAt = claims.planExpiresAt))
    }

    private suspend fun loadCatalog(): Outcome<PlanCatalog> =
        catalogCache.getOrLoad("catalog") {
            offlineCache.getOrFetch("plan:catalog", PlanCatalog.serializer()) {
                apiCall {
                    val response = planApi.planCatalog()
                    if (!response.isSuccessful) throw HttpException(response)
                    val body = requireNotNull(response.body()) { "planCatalog: successful response with null body" }
                    PlanCatalog(
                        plans = body.plans,
                        features = body.features,
                        limits = body.limits.mapValues { (_, v) -> PlanLimits(maxSubjects = v.maxSubjects, features = v.features) },
                    )
                }
            }
        }

    private suspend fun loadSnapshot(token: String?): Outcome<EffectiveLicenseSnapshot?> =
        // No persistent offline cache here on purpose: the license snapshot is a
        // per-user entitlement grant. Serving a week-old snapshot could keep a
        // downgraded plan unlocked, so entitlements fail CLOSED — a failed fetch
        // falls through to the JWT plan rather than a stale disk grant. The 5-min
        // in-memory TtlCache still absorbs repeat reads.
        snapshotCache.getOrLoad(snapshotKey(token)) {
            apiCall {
                val response = licenseApi.licenseCurrent()
                if (!response.isSuccessful) throw HttpException(response)
                val body = requireNotNull(response.body()) { "licenseCurrent: successful response with null body" }
                EffectiveLicenseSnapshot(
                    plan = body.plan.value,
                    licenseId = body.licenseId,
                    licenseActive = body.licenseActive,
                    licenseExpiresAt = body.licenseExpiresAt,
                    status = body.status.value,
                    isTrial = body.isTrial,
                    graceUntil = body.graceUntil,
                    licenseKey = body.licenseKey,
                )
            }
        }

    private fun sessionKey(token: String?): String = "me:${tokenFingerprint(token)}"

    private fun snapshotKey(token: String?): String = "snapshot:${tokenFingerprint(token)}"

    private fun tokenFingerprint(token: String?): String {
        if (token.isNullOrBlank()) return "anonymous"
        val digest = MessageDigest.getInstance("SHA-256").digest(token.toByteArray(Charsets.UTF_8))
        return digest.take(8).joinToString("") { "%02x".format(it) }
    }

    /** Clears cached entitlements — call on logout. */
    override suspend fun clearCache() {
        catalogCache.clear()
        snapshotCache.clear()
        entitlementsCache.clear()
    }
}
