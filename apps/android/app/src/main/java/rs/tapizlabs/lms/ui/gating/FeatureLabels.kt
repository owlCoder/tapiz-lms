package rs.tapizlabs.lms.ui.gating

/**
 * Human-readable (sr-Latn) names for backend feature keys, used by the upsell
 * sheet and the license card's "what's included" list. Unknown keys fall back to
 * the raw key so a newly-added backend feature still renders something sensible.
 */
object FeatureLabels {
    private val labels = mapOf(
        "qr_attendance" to "QR prisustvo",
        "score_sheets" to "Tabele poena",
        "pdf_export" to "PDF izvoz",
        "two_fa" to "Dvofaktorska zaštita",
        "materials" to "Materijali",
        "posts" to "Objave",
        "notifications" to "Notifikacije",
        "analytics" to "Analitika",
        "quizzes" to "Kvizovi",
        "practical_activities" to "Praktične aktivnosti",
        "forms" to "Forme",
        "csv_export" to "CSV izvoz",
        "documents" to "Dokumenti",
        "absence_reports" to "Izveštaji o odsustvu",
        "admin_panel" to "Admin panel",
        "sso" to "SSO prijava",
        "sla" to "SLA podrška",
    )

    fun label(key: String): String = if (key == "*") "Sve funkcionalnosti" else labels[key] ?: key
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
 * sync with the landing copy when plans change.
 */
object PlanMarketing {
    private val features = mapOf(
        "starter" to listOf(
            "Do 2 predmeta",
            "QR evidencija prisustva",
            "Bodovne tabele",
            "PDF izvoz",
            "2FA zaštita",
        ),
        "pro" to listOf(
            "Neograničen broj predmeta",
            "Nastavne objave i materijali",
            "Upravljanje studentima i grupama",
            "Kvizovi i provera znanja",
            "Praktične aktivnosti",
            "Obaveštenja",
            "PDF izvoz",
            "Prioritetna podrška",
        ),
        "institution" to listOf(
            "Sve iz Pro plana",
            "Kompletna analitika i napredni izveštaji",
            "Session compare i poređenje predmeta",
            "Tapiz Forms kroz departmane i timove",
            "Tapiz Docs radni prostor za institucionalne materijale",
            "CSV izvoz i izveštaji o izostancima",
        ),
    )

    fun featuresFor(plan: String): List<String> = features[plan] ?: features.getValue("starter")
}
