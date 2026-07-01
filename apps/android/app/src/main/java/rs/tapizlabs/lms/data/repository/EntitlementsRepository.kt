package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.jsonPrimitive
import rs.tapizlabs.lms.core.JwtClaims
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.local.TokenStore
import rs.tapizlabs.lms.data.model.EffectiveLicenseSnapshot
import rs.tapizlabs.lms.data.model.FALLBACK_PLAN_CATALOG
import rs.tapizlabs.lms.data.model.PlanCatalog
import rs.tapizlabs.lms.data.model.PlanLimits
import retrofit2.HttpException
import rs.tapizlabs.lms.data.remote.TapizApi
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
    private val api: TapizApi,
    private val planApi: PlanApi,
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val catalogCache = TtlCache<String, PlanCatalog>(ttlMillis = 300_000)
    private val snapshotCache = TtlCache<String, EffectiveLicenseSnapshot?>(ttlMillis = 300_000)
    private val entitlementsCache = TtlCache<String, Entitlements>(ttlMillis = 300_000)
    private val rawJson = Json { ignoreUnknownKeys = true }

    suspend fun entitlements(): Outcome<Entitlements> {
        val token = tokenStore.current()
        return entitlementsCache.getOrLoad(sessionKey(token)) { resolve(token) }
    }

    /** Force a fresh resolve — clears all caches so the next read hits the API. */
    suspend fun refresh(): Outcome<Entitlements> {
        val token = tokenStore.current()
        catalogCache.invalidate("catalog")
        snapshotCache.invalidate(snapshotKey(token))
        entitlementsCache.invalidate(sessionKey(token))
        return entitlements()
    }

    private suspend fun resolve(token: String?): Outcome<Entitlements> {
        val claims = JwtClaims.decode(token)

        // Fetch the license snapshot for the LicenseDetailOverlay display (status,
        // expiry, grace period). Not used for plan resolution — the JWT plan claim
        // is authoritative (backend embeds the effective plan on every token issue).
        val snapshot: EffectiveLicenseSnapshot? =
            if (claims.canResolveLicense) (loadSnapshot(token) as? Outcome.Success)?.data else null

        val catalog = (loadCatalog() as? Outcome.Success)?.data ?: FALLBACK_PLAN_CATALOG
        // If we have a snapshot and the license is NOT active/expired, force starter
        // regardless of what the JWT says (the JWT may be stale from before revocation).
        // If the snapshot shows an active license, use its plan (most accurate).
        // Fall back to the JWT plan only when the snapshot is unavailable.
        val plan = when {
            snapshot != null && (!snapshot.licenseActive || snapshot.isExpired()) -> "starter"
            snapshot?.plan != null -> snapshot.plan
            else -> claims.plan ?: "starter"
        }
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
        // No persistent offline cache: a week-old snapshot could keep a revoked license
        // unlocked. The 5-min in-memory TtlCache absorbs repeat reads.
        // Parse raw JSON so the `plan` field accepts any string (e.g. "campus") without
        // failing — the generated model's Plan enum only knows starter/pro/institution.
        snapshotCache.getOrLoad(snapshotKey(token)) {
            try {
                val response = api.licenseCurrentRaw()
                if (!response.isSuccessful) throw HttpException(response)
                val raw = response.body()?.string() ?: return@getOrLoad Outcome.Failure("empty body")
                val obj = rawJson.parseToJsonElement(raw) as? JsonObject
                    ?: return@getOrLoad Outcome.Failure("malformed body")
                Outcome.Success(EffectiveLicenseSnapshot(
                    plan = obj["plan"]?.jsonPrimitive?.content,
                    licenseId = obj["licenseId"]?.jsonPrimitive?.content?.toIntOrNull(),
                    licenseActive = obj["licenseActive"]?.jsonPrimitive?.booleanOrNull ?: false,
                    licenseExpiresAt = obj["licenseExpiresAt"]?.jsonPrimitive?.content?.takeIf { it != "null" },
                    status = obj["status"]?.jsonPrimitive?.content ?: "none",
                    isTrial = obj["isTrial"]?.jsonPrimitive?.booleanOrNull ?: false,
                    graceUntil = obj["graceUntil"]?.jsonPrimitive?.content?.takeIf { it != "null" },
                    licenseKey = obj["licenseKey"]?.jsonPrimitive?.content?.takeIf { it != "null" },
                ))
            } catch (e: HttpException) {
                Outcome.Failure("license: ${e.code()}", e.code())
            } catch (e: Exception) {
                Outcome.Failure("license fetch failed")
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
