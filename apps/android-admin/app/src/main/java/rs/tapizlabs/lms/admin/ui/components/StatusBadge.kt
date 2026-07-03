package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlms.sdk.generated.models.BillingList200ResponseInner

/** Localized label + semantic colour for an invoice [BillingList200ResponseInner.Status]. */
@Composable
fun invoiceStatusLabel(status: BillingList200ResponseInner.Status): String = when (status) {
    BillingList200ResponseInner.Status.draft -> stringResource(R.string.invoice_status_draft)
    BillingList200ResponseInner.Status.issued -> stringResource(R.string.invoice_status_issued)
    BillingList200ResponseInner.Status.paid -> stringResource(R.string.invoice_status_paid)
    BillingList200ResponseInner.Status.void -> stringResource(R.string.invoice_status_void)
}

@Composable
fun invoiceStatusColor(status: BillingList200ResponseInner.Status): Color = when (status) {
    BillingList200ResponseInner.Status.draft -> AppColors.textSecondary
    BillingList200ResponseInner.Status.issued -> AppColors.variant
    BillingList200ResponseInner.Status.paid -> AppColors.primary
    BillingList200ResponseInner.Status.void -> AppColors.danger
}

/** Small rounded pill showing an invoice's status, coloured per [invoiceStatusColor]. */
@Composable
fun StatusBadge(status: BillingList200ResponseInner.Status, modifier: Modifier = Modifier) {
    val color = invoiceStatusColor(status)
    Text(
        invoiceStatusLabel(status),
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.Bold,
        color = color,
        modifier = modifier
            .clip(RoundedCornerShape(999.dp))
            .background(color.copy(alpha = 0.15f))
            .padding(horizontal = 10.dp, vertical = 4.dp),
    )
}
