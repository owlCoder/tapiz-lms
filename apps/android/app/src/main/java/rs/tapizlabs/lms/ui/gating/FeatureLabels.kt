package rs.tapizlabs.lms.ui.gating

import rs.tapizlabs.lms.ui.i18n.CurrentStrings

/**
 * Human-readable names for backend feature keys, used by the upsell
 * sheet and the license card's "what's included" list. Unknown keys fall back to
 * the raw key so a newly-added backend feature still renders something sensible.
 * Not a composable, so it reads the active language snapshot via [CurrentStrings].
 */
object FeatureLabels {
    private fun labels(): Map<String, String> {
        val s = CurrentStrings.value
        return mapOf(
            "qr_attendance" to s.featureQrAttendance,
            "score_sheets" to s.featureScoreSheets,
            "pdf_export" to s.featurePdfExport,
            "two_fa" to s.featureTwoFa,
            "materials" to s.featureMaterials,
            "posts" to s.featurePosts,
            "notifications" to s.featureNotifications,
            "analytics" to s.featureAnalytics,
            "quizzes" to s.featureQuizzes,
            "practical_activities" to s.featurePracticalActivities,
            "forms" to s.featureForms,
            "csv_export" to s.featureCsvExport,
            "documents" to s.featureDocuments,
            "absence_reports" to s.featureAbsenceReports,
            "admin_panel" to s.featureAdminPanel,
            "sso" to s.featureSso,
            "sla" to s.featureSla,
        )
    }

    fun label(key: String): String = if (key == "*") CurrentStrings.value.featureGeneric else labels()[key] ?: key
}

/** Display name for a plan id (matches web `PLAN_LABELS`; institution → "Campus"). */
fun planLabel(plan: String): String = when (plan) {
    "starter" -> "Starter"
    "pro" -> "Pro"
    "institution" -> "Campus"
    else -> plan.replaceFirstChar { it.uppercase() }
}

/**
 * The marketing "what's included" bullet list per plan, mirroring the landing
 * pricing section (`tapiz-reactjs-ui` → `i18n/locales/sr/landing.json`
 * `pricing.plans.<type>.features`). Shown in the Settings license card so users
 * see the same plan description as the website, not raw feature keys. Keep in
 * sync with the landing copy when plans change. Not a composable, so it reads
 * the active language snapshot via [CurrentStrings].
 */
object PlanMarketing {
    private fun features(): Map<String, List<String>> {
        val s = CurrentStrings.value
        return mapOf(
            "starter" to s.planFeaturesStarter,
            "pro" to s.planFeaturesPro,
            "institution" to s.planFeaturesInstitution,
        )
    }

    fun featuresFor(plan: String): List<String> = features()[plan] ?: features().getValue("starter")
}
