package rs.tapizlms.app.ui.gating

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
