package rs.tapizlabs.lms.ui.assistant.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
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
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.repository.Entitlements
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.gating.planLabel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Effective license status, derived once from [Entitlements] (web parity). */
private fun effectiveStatus(entitlements: Entitlements): String {
    val snapshot = entitlements.snapshot
    val expiresIso = snapshot?.licenseExpiresAt ?: entitlements.planExpiresAt
    val hasPaidPlan = entitlements.plan != "starter"
    return snapshot?.status ?: if (hasPaidPlan && expiresIso != null) "active" else "none"
}

/**
 * Compact license row for the settings list: plan + status chip + chevron. The full
 * breakdown (validity, grace period, included features) opens in [LicenseDetailOverlay]
 * so the settings page stays uncluttered.
 */
@Composable
fun LicenseSummaryCard(entitlements: Entitlements, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val snapshot = entitlements.snapshot
    val status = effectiveStatus(entitlements)
    val strings = LocalStrings.current
    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.WorkspacePremium, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(strings.licensePlanFormat(planLabel(entitlements.plan)), style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                Text(strings.licenseDetailsLabel, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            if (snapshot?.isTrial == true) {
                StatusChip(strings.licenseTrialBadge, ChipTone.Info)
                Spacer(Modifier.size(8.dp))
            }
            StatusChip(statusLabel(status, strings), statusTone(status))
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 6.dp).size(20.dp),
            )
        }
    }
}

/** Full license breakdown in a bottom-sheet — opened from [LicenseSummaryCard]. */
@Composable
fun LicenseDetailOverlay(entitlements: Entitlements, visible: Boolean, onDismiss: () -> Unit) {
    val snapshot = entitlements.snapshot
    val features = rs.tapizlabs.lms.ui.gating.PlanMarketing.featuresFor(entitlements.plan)
    val status = effectiveStatus(entitlements)
    val expiresIso = snapshot?.licenseExpiresAt ?: entitlements.planExpiresAt
    val strings = LocalStrings.current

    SheetOverlay(visible = visible, title = strings.sectionLicense, onDismiss = onDismiss, heightFraction = null, icon = Icons.Outlined.WorkspacePremium) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.WorkspacePremium, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Text(strings.licensePlanFormat(planLabel(entitlements.plan)), style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                }
                if (snapshot?.isTrial == true) StatusChip(strings.licenseTrialBadge, ChipTone.Info)
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                StatusChip(statusLabel(status, strings), statusTone(status))
                val expires = expiresIso?.let { DateFormat.date(it) }?.takeIf { it.isNotBlank() }
                if (expires != null) {
                    Spacer(Modifier.size(8.dp))
                    Text(strings.licenseValidUntilFormat(expires), style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }
            snapshot?.graceUntil?.let { grace ->
                Text(
                    strings.licenseGraceUntilFormat(DateFormat.date(grace)),
                    style = MaterialTheme.typography.bodySmall,
                    color = AppColors.coral,
                )
            }

            Text(strings.licenseIncludedLabel, style = MaterialTheme.typography.titleSmall, color = AppColors.textSecondary, fontWeight = FontWeight.SemiBold)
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

private fun statusLabel(status: String, strings: rs.tapizlabs.lms.ui.i18n.Strings): String = when (status) {
    "active" -> strings.licenseStatusActive
    "expired" -> strings.licenseStatusExpired
    "revoked" -> strings.licenseStatusRevoked
    "deactivated" -> strings.licenseStatusDeactivated
    "unused" -> strings.licenseUnusedLabel
    else -> strings.licenseNoneLabel
}

private fun statusTone(status: String): ChipTone = when (status) {
    "active" -> ChipTone.Success
    "expired", "revoked", "deactivated" -> ChipTone.Danger
    else -> ChipTone.Muted
}
