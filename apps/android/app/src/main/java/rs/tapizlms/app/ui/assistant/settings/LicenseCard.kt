package rs.tapizlms.app.ui.assistant.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.core.DateFormat
import rs.tapizlms.app.data.repository.Entitlements
import rs.tapizlms.app.ui.components.ChipTone
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.StatusChip
import rs.tapizlms.app.ui.gating.planLabel
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Assistant-only license card: plan, status/validity, and the included features
 * for the effective plan — rendered entirely from already-resolved
 * [Entitlements] (no extra fetch). Mirrors §Faza 5 of the plan and the web
 * license summary.
 */
@Composable
fun LicenseCard(entitlements: Entitlements, modifier: Modifier = Modifier) {
    val snapshot = entitlements.snapshot
    // The "what's included" list mirrors the website's pricing copy for the
    // effective plan (see PlanMarketing) rather than raw backend feature keys.
    val features = rs.tapizlms.app.ui.gating.PlanMarketing.featuresFor(entitlements.plan)

    GlassCard(modifier = modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.WorkspacePremium, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Text("Licenca", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                    Text(planLabel(entitlements.plan) + " plan", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
                if (snapshot?.isTrial == true) StatusChip("Probni", ChipTone.Info)
            }

            // Status + validity. Web parity: the expiry falls back to the JWT's
            // planExpiresAt when the snapshot has none, and a non-starter plan with
            // a (future) expiry but no snapshot still reads as an active license
            // instead of "Nema licence".
            val expiresIso = snapshot?.licenseExpiresAt ?: entitlements.planExpiresAt
            val hasPaidPlan = entitlements.plan != "starter"
            val status = snapshot?.status
                ?: if (hasPaidPlan && expiresIso != null) "active" else "none"
            Row(verticalAlignment = Alignment.CenterVertically) {
                StatusChip(statusLabel(status), statusTone(status))
                val expires = expiresIso?.let { DateFormat.date(it) }?.takeIf { it.isNotBlank() }
                if (expires != null) {
                    Spacer(Modifier.size(8.dp))
                    Text("važi do $expires", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }
            snapshot?.graceUntil?.let { grace ->
                Text(
                    "Grejs period do ${DateFormat.date(grace)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = AppColors.coral,
                )
            }

            // What's included — the marketing bullet list for this plan.
            Text("Uključeno", style = MaterialTheme.typography.titleSmall, color = AppColors.textSecondary, fontWeight = FontWeight.SemiBold)
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                features.forEach { FeatureRow(it) }
            }
        }
    }
}

@Composable
private fun FeatureRow(label: String) {
    Row(verticalAlignment = Alignment.Top) {
        Icon(
            Icons.Outlined.Check,
            contentDescription = null,
            tint = AppColors.primary,
            modifier = Modifier.size(18.dp).padding(top = 1.dp),
        )
        Spacer(Modifier.size(8.dp))
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
    }
}

private fun statusLabel(status: String): String = when (status) {
    "active" -> "Aktivna"
    "expired" -> "Istekla"
    "revoked" -> "Opozvana"
    "deactivated" -> "Deaktivirana"
    "unused" -> "Neiskorišćena"
    else -> "Nema licence"
}

private fun statusTone(status: String): ChipTone = when (status) {
    "active" -> ChipTone.Success
    "expired", "revoked", "deactivated" -> ChipTone.Danger
    else -> ChipTone.Muted
}
