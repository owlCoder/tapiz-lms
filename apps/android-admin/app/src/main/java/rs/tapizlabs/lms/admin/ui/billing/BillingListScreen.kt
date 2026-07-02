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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.core.formatMinor
import rs.tapizlabs.lms.admin.ui.components.StatusBadge
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.apis.BillingApi
import rs.tapizlms.sdk.generated.models.BillingList200ResponseInner

private data class StatusFilterOption(val value: BillingApi.StatusBillingList?, val label: String)

private val statusFilterOptions = listOf(
    StatusFilterOption(null, "Sve"),
    StatusFilterOption(BillingApi.StatusBillingList.draft, "Nacrt"),
    StatusFilterOption(BillingApi.StatusBillingList.issued, "Izdato"),
    StatusFilterOption(BillingApi.StatusBillingList.paid, "Naplaćeno"),
    StatusFilterOption(BillingApi.StatusBillingList.void, "Stornirano"),
)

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
    onCreateDraft: () -> Unit,
    vm: BillingListViewModel = hiltViewModel(),
) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    AdminGlowBackground {
        Scaffold(
            containerColor = Color.Transparent,
            floatingActionButton = {
                FloatingActionButton(
                    onClick = onCreateDraft,
                    containerColor = AppColors.hero,
                    contentColor = AppColors.onHero,
                    shape = RoundedCornerShape(18.dp),
                ) {
                    Icon(Icons.Filled.Add, contentDescription = "Nova faktura")
                }
            },
        ) { padding ->
            Column(modifier = Modifier.fillMaxSize().padding(padding)) {
                Column(modifier = Modifier.padding(horizontal = Spacing.xxl)) {
                    Spacer(Modifier.padding(top = Spacing.md))
                    Text(
                        "Fakture",
                        style = MaterialTheme.typography.displayMedium,
                        color = AppColors.textPrimary,
                    )
                    Spacer(Modifier.padding(top = Spacing.lg))

                    OutlinedTextField(
                        value = state.search,
                        onValueChange = vm::onSearchChange,
                        placeholder = { Text("Pretraga po kupcu ili broju fakture") },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                        singleLine = true,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth(),
                        colors = billingTextFieldColors(),
                    )

                    Spacer(Modifier.padding(top = Spacing.md))

                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
                    ) {
                        statusFilterOptions.forEach { option ->
                            val selected = state.statusFilter == option.value
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(if (selected) AppColors.hero else AppColors.card)
                                    .border(
                                        1.dp,
                                        if (selected) Color.Transparent else AppColors.border,
                                        RoundedCornerShape(999.dp),
                                    )
                                    .clickable { vm.onStatusFilterChange(option.value) }
                                    .padding(horizontal = Spacing.lg, vertical = Spacing.sm),
                            ) {
                                Text(
                                    option.label,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = if (selected) AppColors.onHero else AppColors.textSecondary,
                                )
                            }
                        }
                    }
                    Spacer(Modifier.padding(top = Spacing.md))
                }

                when {
                    state.isLoading && state.invoices.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = AppColors.hero)
                        }
                    }
                    state.error != null && state.invoices.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            Text(state.error.orEmpty(), color = AppColors.textSecondary)
                        }
                    }
                    state.invoices.isEmpty() -> {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            Text("Nema faktura koje odgovaraju pretrazi.", color = AppColors.textSecondary)
                        }
                    }
                    else -> {
                        LazyColumn(
                            contentPadding = PaddingValues(horizontal = Spacing.xxl, vertical = Spacing.sm),
                            verticalArrangement = Arrangement.spacedBy(Spacing.md),
                        ) {
                            items(state.invoices, key = { it.id }) { invoice ->
                                InvoiceRow(invoice = invoice, onClick = { onOpenInvoice(invoice.id) })
                            }
                            item { Spacer(Modifier.padding(top = Spacing.xxxl)) }
                        }
                    }
                }
            }
        }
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
                invoice.number ?: "Nacrt #${invoice.id}",
                style = MaterialTheme.typography.bodyLarge,
                fontWeight = FontWeight.SemiBold,
                color = AppColors.textPrimary,
            )
            Text(
                invoice.buyerName ?: "Nepoznat kupac",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            Spacer(Modifier.padding(top = Spacing.xs))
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
