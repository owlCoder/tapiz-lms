package rs.tapizlabs.lms.admin.ui.billing

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.size
import androidx.compose.animation.animateColorAsState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.core.formatMinor
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.Refreshable
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.components.StatusBadge
import rs.tapizlabs.lms.admin.ui.components.invoiceStatusColor
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.ScreenHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.apis.BillingApi
import rs.tapizlms.sdk.generated.models.BillingList200ResponseInner

private data class StatusFilterOption(val value: BillingApi.StatusBillingList?, val label: String)

@Composable
private fun statusFilterOptions() = listOf(
    StatusFilterOption(null, stringResource(R.string.billing_filter_all)),
    StatusFilterOption(BillingApi.StatusBillingList.draft, stringResource(R.string.invoice_status_draft)),
    StatusFilterOption(BillingApi.StatusBillingList.issued, stringResource(R.string.invoice_status_issued)),
    StatusFilterOption(BillingApi.StatusBillingList.paid, stringResource(R.string.invoice_status_paid)),
    StatusFilterOption(BillingApi.StatusBillingList.void, stringResource(R.string.invoice_status_void)),
)

/** Maps a filter's status value to the same semantic colour used on [StatusBadge]; `null` ("Sve") has no dot. */
@Composable
private fun filterDotColor(value: BillingApi.StatusBillingList?): Color? = when (value) {
    null -> null
    BillingApi.StatusBillingList.draft -> invoiceStatusColor(BillingList200ResponseInner.Status.draft)
    BillingApi.StatusBillingList.issued -> invoiceStatusColor(BillingList200ResponseInner.Status.issued)
    BillingApi.StatusBillingList.paid -> invoiceStatusColor(BillingList200ResponseInner.Status.paid)
    BillingApi.StatusBillingList.void -> invoiceStatusColor(BillingList200ResponseInner.Status.void)
}

@Composable
private fun billingTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.card,
    unfocusedContainerColor = AppColors.card,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    focusedPlaceholderColor = AppColors.textSecondary,
    unfocusedPlaceholderColor = AppColors.textSecondary,
    focusedLeadingIconColor = AppColors.hero,
    unfocusedLeadingIconColor = AppColors.textSecondary,
    cursorColor = AppColors.hero,
)

@Composable
fun BillingListScreen(
    onOpenInvoice: (Int) -> Unit,
    vm: BillingListViewModel = hiltViewModel(),
) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showCreateSheet by rememberSaveable { mutableStateOf(false) }

    BlurredBackdrop(blurred = showCreateSheet) {
        Scaffold(
            containerColor = Color.Transparent,
        ) { padding ->
            Column(modifier = Modifier.fillMaxSize().padding(padding)) {
                Column(modifier = Modifier.padding(horizontal = Spacing.xxl)) {
                    ScreenHeader(
                        stringResource(R.string.billing_list_title),
                        trailing = {
                            IconButton(onClick = { showCreateSheet = true }) {
                                Icon(Icons.Filled.Add, contentDescription = stringResource(R.string.billing_new_invoice_cd), tint = AppColors.accentOnSurface)
                            }
                        },
                    )
                    Spacer(Modifier.height(Spacing.lg))

                    OutlinedTextField(
                        value = state.search,
                        onValueChange = vm::onSearchChange,
                        placeholder = { Text(stringResource(R.string.billing_search_placeholder)) },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                        singleLine = true,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth(),
                        colors = billingTextFieldColors(),
                    )

                    Spacer(Modifier.height(Spacing.md))

                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
                    ) {
                        statusFilterOptions().forEach { option ->
                            val selected = state.statusFilter == option.value
                            val bg by animateColorAsState(if (selected) AppColors.hero else AppColors.card, label = "filterBg")
                            val borderColor by animateColorAsState(if (selected) Color.Transparent else AppColors.border, label = "filterBorder")
                            val fg by animateColorAsState(if (selected) AppColors.onHero else AppColors.textSecondary, label = "filterFg")
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(bg)
                                    .border(1.dp, borderColor, RoundedCornerShape(999.dp))
                                    .clickable { vm.onStatusFilterChange(option.value) }
                                    .padding(horizontal = Spacing.lg, vertical = Spacing.sm),
                            ) {
                                Text(
                                    option.label,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = fg,
                                )
                            }
                        }
                    }
                    Spacer(Modifier.height(Spacing.md))
                }

                when {
                    state.isLoading && state.invoices.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize().padding(horizontal = Spacing.xxl)) {
                            SkeletonList()
                        }
                    }
                    state.error != null && state.invoices.isEmpty() -> {
                        Box(
                            modifier = Modifier.fillMaxSize().padding(horizontal = Spacing.xxl),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                state.error.orEmpty(),
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textSecondary,
                                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                            )
                        }
                    }
                    state.invoices.isEmpty() -> {
                        Box(
                            modifier = Modifier.fillMaxSize().padding(horizontal = Spacing.xxl),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                stringResource(R.string.billing_empty_search),
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textSecondary,
                                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                            )
                        }
                    }
                    else -> {
                        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
                            LazyColumn(
                                contentPadding = PaddingValues(horizontal = Spacing.xxl, vertical = Spacing.sm),
                                verticalArrangement = Arrangement.spacedBy(Spacing.md),
                            ) {
                                items(state.invoices, key = { it.id }) { invoice ->
                                    InvoiceRow(invoice = invoice, onClick = { onOpenInvoice(invoice.id) })
                                }
                                item { Spacer(Modifier.height(NavBarClearance)) }
                            }
                        }
                    }
                }
            }
        }
    }

    AdminBottomSheet(visible = showCreateSheet, onDismissRequest = { showCreateSheet = false }) {
        BillingFormSheetContent(onSaved = { showCreateSheet = false })
    }
}

@Composable
private fun InvoiceRow(invoice: BillingList200ResponseInner, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .clickable(onClick = onClick)
            .padding(Spacing.lg),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                invoice.number ?: stringResource(R.string.billing_draft_number, invoice.id),
                style = MaterialTheme.typography.bodyLarge,
                fontWeight = FontWeight.SemiBold,
                color = AppColors.textPrimary,
            )
            Text(
                invoice.buyerName ?: stringResource(R.string.billing_unknown_buyer),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            Spacer(Modifier.height(Spacing.xs))
            StatusBadge(invoice.status)
        }
        Text(
            formatMinor(invoice.totalMinor, invoice.currency),
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
            color = AppColors.textPrimary,
        )
    }
}
