@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package rs.tapizlabs.lms.admin.ui.billing

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Download
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.DateFormat
import rs.tapizlabs.lms.admin.core.formatMinor
import rs.tapizlabs.lms.admin.data.remote.PdfDownloader
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.components.StatusBadge
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.BillingGet200Response
import rs.tapizlms.sdk.generated.models.BillingGet200ResponseLinesInner

@Composable
private fun dialogTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.cardAlt,
    unfocusedContainerColor = AppColors.cardAlt,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    cursorColor = AppColors.hero,
)

@Composable
fun BillingDetailScreen(
    onBack: () -> Unit,
    onEditDraft: (Int) -> Unit,
    vm: BillingDetailViewModel = hiltViewModel(),
    pdfDownloader: PdfDownloader,
) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()

    var showMarkPaidDialog by remember { mutableStateOf(false) }
    var showVoidDialog by remember { mutableStateOf(false) }

    BlurredBackdrop(blurred = showMarkPaidDialog || showVoidDialog) {
        Scaffold(
            containerColor = Color.Transparent,
            topBar = {
                TopAppBar(
                    title = {
                        Text(
                            state.invoice?.number ?: "Faktura",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = AppColors.textPrimary,
                        )
                    },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(
                                Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Nazad",
                                tint = AppColors.textPrimary,
                            )
                        }
                    },
                    actions = {
                        val invoice = state.invoice
                        if (invoice != null && invoice.status != BillingGet200Response.Status.draft) {
                            IconButton(
                                onClick = {
                                    scope.launch {
                                        val fileName = "${invoice.number ?: "faktura-${invoice.id}"}.pdf"
                                        when (val result = pdfDownloader.download(context, invoice.id, fileName)) {
                                            is PdfDownloader.Result.Success -> pdfDownloader.openFile(context, result.file)
                                            is PdfDownloader.Result.Failure -> { /* surfaced via actionError */ }
                                        }
                                    }
                                },
                            ) {
                                Icon(
                                    Icons.Filled.Download,
                                    contentDescription = "Preuzmi PDF",
                                    tint = AppColors.textPrimary,
                                )
                            }
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = Color.Transparent,
                        titleContentColor = AppColors.textPrimary,
                    ),
                )
            },
        ) { padding ->
            Box(modifier = Modifier.fillMaxSize().padding(padding)) {
                when {
                    state.isLoading && state.invoice == null -> {
                        Box(modifier = Modifier.fillMaxSize().padding(horizontal = Spacing.xxl, vertical = Spacing.lg)) {
                            SkeletonList()
                        }
                    }
                    state.error != null && state.invoice == null -> {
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
                    state.invoice != null -> {
                        val invoice = state.invoice!!
                        Column(modifier = Modifier.fillMaxSize()) {
                            LazyColumn(
                                modifier = Modifier.weight(1f),
                                contentPadding = PaddingValues(horizontal = Spacing.xxl, vertical = Spacing.lg),
                                verticalArrangement = Arrangement.spacedBy(Spacing.lg),
                            ) {
                                item { InvoiceHeaderCard(invoice) }
                                item { BuyerCard(invoice) }
                                item { LinesCard(invoice) }
                                if (state.actionError != null) {
                                    item {
                                        Text(
                                            state.actionError.orEmpty(),
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = AppColors.danger,
                                        )
                                    }
                                }
                            }

                            InvoiceActionsBar(
                                invoice = invoice,
                                isBusy = state.isActionInProgress,
                                onIssue = vm::issue,
                                onEdit = { onEditDraft(invoice.id) },
                                onMarkPaid = { showMarkPaidDialog = true },
                                onVoid = { showVoidDialog = true },
                            )
                        }
                    }
                }
            }
        }
    }

    MarkPaidDialog(
        visible = showMarkPaidDialog,
        onDismiss = { showMarkPaidDialog = false },
        onConfirm = { ref ->
            vm.markPaid(ref)
            showMarkPaidDialog = false
        },
    )
    VoidDialog(
        visible = showVoidDialog,
        onDismiss = { showVoidDialog = false },
        onConfirm = { reason ->
            vm.void(reason)
            showVoidDialog = false
        },
    )
}

@Composable
private fun DetailCard(content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .padding(Spacing.lg),
        content = content,
    )
}

@Composable
private fun InvoiceHeaderCard(invoice: BillingGet200Response) {
    DetailCard {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(
                invoice.number ?: "Nacrt #${invoice.id}",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textSecondary,
                maxLines = 1,
                overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f).padding(end = Spacing.sm),
            )
            StatusBadge(invoice.status.toListStatus())
        }
        Spacer(Modifier.height(Spacing.sm))
        Text(
            formatMinor(invoice.totalMinor, invoice.currency),
            style = MaterialTheme.typography.displaySmall,
            fontWeight = FontWeight.Bold,
            color = AppColors.textPrimary,
        )
        Spacer(Modifier.height(Spacing.xs))
        Text(
            "Osnovica ${formatMinor(invoice.subtotalMinor, invoice.currency)} · PDV ${formatMinor(invoice.vatMinor, invoice.currency)} (${invoice.vatRateBps / 100}%)",
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )
        if (invoice.issueDate != null) {
            Text(
                "Izdato ${DateFormat.date(invoice.issueDate)}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
        }
        if (invoice.dueDate != null) {
            Text(
                "Rok za plaćanje ${DateFormat.date(invoice.dueDate)}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
        }
        if (invoice.paidAt != null) {
            Text(
                "Plaćeno ${DateFormat.date(invoice.paidAt)}" + (invoice.paymentRef?.let { " · $it" } ?: ""),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.hero,
            )
        }
        if (invoice.status == BillingGet200Response.Status.void && invoice.voidReason != null) {
            Text(
                "Razlog storniranja: ${invoice.voidReason}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.danger,
            )
        }
    }
}

@Composable
private fun BuyerCard(invoice: BillingGet200Response) {
    DetailCard {
        Text("Kupac", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
        Spacer(Modifier.height(Spacing.sm))
        listOfNotNull(
            invoice.buyerName,
            invoice.buyerLegalName,
            invoice.buyerAddress,
            listOfNotNull(invoice.buyerCity, invoice.buyerCountry).joinToString(", ").ifBlank { null },
            invoice.buyerPib?.let { "PIB $it" },
            invoice.buyerVatId?.let { "PDV broj $it" },
            invoice.buyerRegistrationNo?.let { "MB $it" },
            invoice.buyerEmail,
        ).forEach {
            Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
    }
}

@Composable
private fun LinesCard(invoice: BillingGet200Response) {
    DetailCard {
        Text("Stavke", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
        Spacer(Modifier.height(Spacing.sm))
        invoice.lines.sortedBy { it.sortOrder }.forEachIndexed { index, line ->
            InvoiceLineRow(line, invoice.currency)
            if (index != invoice.lines.lastIndex) {
                HorizontalDivider(color = AppColors.border)
            }
        }
    }
}

@Composable
private fun InvoiceLineRow(line: BillingGet200ResponseLinesInner, currency: String) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm)) {
        Text(line.description, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary)
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(
                "${line.quantity} × ${formatMinor(line.unitPriceMinor, currency)}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            Text(
                formatMinor(line.lineTotalMinor, currency),
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.SemiBold,
                color = AppColors.textPrimary,
            )
        }
    }
}

@Composable
private fun InvoiceActionsBar(
    invoice: BillingGet200Response,
    isBusy: Boolean,
    onIssue: () -> Unit,
    onEdit: () -> Unit,
    onMarkPaid: () -> Unit,
    onVoid: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(AppColors.card)
            .border(1.dp, AppColors.border)
            .padding(Spacing.lg),
        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
    ) {
        when (invoice.status) {
            BillingGet200Response.Status.draft -> {
                SecondaryAction("Izmeni", onEdit, !isBusy, Modifier.weight(1f))
                PrimaryAction("Izdaj", onIssue, !isBusy, Modifier.weight(1f))
            }
            BillingGet200Response.Status.issued -> {
                DangerAction("Storniraj", onVoid, !isBusy, Modifier.weight(1f))
                PrimaryAction("Označi plaćenim", onMarkPaid, !isBusy, Modifier.weight(1f))
            }
            else -> {}
        }
    }
}

@Composable
private fun PrimaryAction(label: String, onClick: () -> Unit, enabled: Boolean, modifier: Modifier) {
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(48.dp),
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = AppColors.hero,
            contentColor = AppColors.onHero,
            disabledContainerColor = AppColors.cardAlt,
            disabledContentColor = AppColors.textSecondary,
        ),
    ) {
        Text(
            label,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun SecondaryAction(label: String, onClick: () -> Unit, enabled: Boolean, modifier: Modifier) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(48.dp),
        shape = RoundedCornerShape(14.dp),
        border = androidx.compose.foundation.BorderStroke(1.dp, AppColors.border),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.textPrimary),
    ) {
        Text(
            label,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun DangerAction(label: String, onClick: () -> Unit, enabled: Boolean, modifier: Modifier) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.height(48.dp),
        shape = RoundedCornerShape(14.dp),
        border = androidx.compose.foundation.BorderStroke(1.dp, AppColors.danger),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.danger),
    ) {
        Text(
            label,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun MarkPaidDialog(visible: Boolean, onDismiss: () -> Unit, onConfirm: (String) -> Unit) {
    var paymentRef by remember { mutableStateOf("") }
    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            Text("Označi kao plaćeno", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.md))
            OutlinedTextField(
                value = paymentRef,
                onValueChange = { paymentRef = it },
                label = { Text("Referenca plaćanja") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = onDismiss,
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text("Otkaži") }
                Button(
                    onClick = { if (paymentRef.isNotBlank()) onConfirm(paymentRef) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                ) {
                    Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Potvrdi", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun VoidDialog(visible: Boolean, onDismiss: () -> Unit, onConfirm: (String) -> Unit) {
    var reason by remember { mutableStateOf("") }
    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            Text("Storniraj fakturu", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.md))
            OutlinedTextField(
                value = reason,
                onValueChange = { reason = it },
                label = { Text("Razlog storniranja") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = onDismiss,
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text("Otkaži") }
                Button(
                    onClick = { if (reason.isNotBlank()) onConfirm(reason) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.danger.copy(alpha = 0.16f), contentColor = AppColors.danger),
                ) {
                    Icon(Icons.Filled.Block, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Potvrdi", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

private fun BillingGet200Response.Status.toListStatus(): rs.tapizlms.sdk.generated.models.BillingList200ResponseInner.Status =
    when (this) {
        BillingGet200Response.Status.draft -> rs.tapizlms.sdk.generated.models.BillingList200ResponseInner.Status.draft
        BillingGet200Response.Status.issued -> rs.tapizlms.sdk.generated.models.BillingList200ResponseInner.Status.issued
        BillingGet200Response.Status.paid -> rs.tapizlms.sdk.generated.models.BillingList200ResponseInner.Status.paid
        BillingGet200Response.Status.void -> rs.tapizlms.sdk.generated.models.BillingList200ResponseInner.Status.void
    }
