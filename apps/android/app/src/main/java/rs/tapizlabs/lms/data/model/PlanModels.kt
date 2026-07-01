package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * Feature gating contract, mirroring the web `usePlan()` flow. The app resolves
 * an effective plan (license snapshot → JWT plan → "starter") and checks the
 * catalog's feature list for that plan. Heavy edit flows are web-only; the app
 * only ever gates read/lightweight surfaces.
 *
 * Keep these keys in sync with `tapiz-rest-api/src/Domain/plan/planCatalog.ts`
 * (the backend `requireFeature` middleware uses the same strings). Adding a new
 * key here without a backend counterpart simply means it is never granted.
 */
object FeatureKeys {
    const val NOTIFICATIONS = "notifications"
    const val MATERIALS = "materials"
    const val QUIZZES = "quizzes"
    const val FORMS = "forms"
    const val POSTS = "posts"
    const val ANALYTICS = "analytics"
    const val DOCUMENTS = "documents"
    const val PRACTICAL_ACTIVITIES = "practical_activities"
}

/** Response of `GET /plans/catalog`: each plan name → its limits (incl. features). */
@Serializable
data class PlanCatalog(
    val plans: List<String> = emptyList(),
    val features: List<String> = emptyList(),
    val limits: Map<String, PlanLimits> = emptyMap(),
) {
    /**
     * Feature list for [plan]. Falls back to the fallback catalog, and if the plan
     * is still unknown (e.g. a custom plan like "campus" not in the catalog), treats
     * it as institution-level (["*"]) so custom/enterprise plans don't silently
     * degrade to starter.
     */
    fun featuresFor(plan: String): List<String> =
        limits[plan]?.features
            ?: FALLBACK_PLAN_CATALOG.limits[plan]?.features
            ?: if (plan == "starter") FALLBACK_PLAN_CATALOG.limits.getValue("starter").features
            else listOf("*")
}

@Serializable
data class PlanLimits(
    val maxSubjects: Int? = null,
    val features: List<String> = emptyList(),
)

/**
 * Hardcoded catalog used when `GET /plans/catalog` is unreachable, mirroring the
 * web `FALLBACK_PLAN_CATALOG`. Keeps gating sensible offline / on transient API
 * failures instead of silently locking everything.
 */
val FALLBACK_PLAN_CATALOG = PlanCatalog(
    plans = listOf("starter", "pro", "institution"),
    features = listOf(
        "qr_attendance", "score_sheets", "pdf_export", "two_fa", "materials", "posts",
        "notifications", "analytics", "quizzes", "practical_activities", "forms",
        "csv_export", "documents", "absence_reports", "admin_panel", "sso", "sla",
    ),
    limits = mapOf(
        "starter" to PlanLimits(
            maxSubjects = 2,
            features = listOf("qr_attendance", "score_sheets", "pdf_export", "two_fa", "materials", "posts"),
        ),
        "pro" to PlanLimits(
            maxSubjects = null,
            features = listOf(
                "qr_attendance", "score_sheets", "pdf_export", "two_fa", "materials", "posts",
                "notifications", "quizzes", "practical_activities",
            ),
        ),
        "institution" to PlanLimits(maxSubjects = null, features = listOf("*")),
    ),
)

/**
 * Response of `GET /license/current` (an `EffectiveLicenseSnapshot`). Tolerant of
 * missing fields; `licenseKey` is only present for faculty managers (not assistants),
 * so it's optional. `status` is one of unused/active/revoked/expired/deactivated/none.
 */
@Serializable
data class EffectiveLicenseSnapshot(
    // Nullable so a snapshot without a plan falls THROUGH to the JWT plan rather
    // than masking it with "starter" (web parity: snapshot.plan ?? jwt.plan).
    val plan: String? = null,
    val licenseId: Int? = null,
    val licenseActive: Boolean = false,
    val licenseExpiresAt: String? = null,
    val status: String = "none",
    val isTrial: Boolean = false,
    val graceUntil: String? = null,
    val licenseKey: String? = null,
) {
    /** True when the license has a known expiry date that is in the past. */
    fun isExpired(): Boolean {
        val iso = licenseExpiresAt ?: return false
        return try {
            java.time.Instant.parse(iso) < java.time.Instant.now()
        } catch (_: Exception) { false }
    }
}
