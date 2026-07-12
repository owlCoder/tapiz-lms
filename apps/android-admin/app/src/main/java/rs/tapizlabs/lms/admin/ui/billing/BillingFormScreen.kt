@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package rs.tapizlabs.lms.admin.ui.billing

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AttachMoney
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.LocationCity
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Numbers
import androidx.compose.material.icons.filled.Percent
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Tag
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.core.formatMinor
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.BillingCreateDraftRequest

@Composable
private fun formTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.cardAlt,
    unfocusedContainerColor = AppColors.cardAlt,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    focusedTrailingIconColor = AppColors.hero,
    unfocusedTrailingIconColor = AppColors.textSecondary,
    cursorColor = AppColors.hero,
)

@Composable
fun BillingFormScreen(
    onBack: () -> Unit,
    onSaved: () -> Unit,
    vm: BillingFormViewModel = hiltViewModel(),
) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(state.saved) {
        if (state.saved) onSaved()
    }

    Scaffold(
        containerColor = Color.Transparent,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        stringResource(if (state.invoiceId != null) R.string.billing_form_edit_title else R.string.billing_form_new_title),
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = AppColors.textPrimary,
                    )
                },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = stringResource(R.string.billing_back),
                            tint = AppColors.textPrimary,
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color.Transparent,
                    titleContentColor = AppColors.textPrimary,
                ),
            )
        },
    ) { padding ->
        BillingFormContent(state = state, vm = vm, modifier = Modifier.padding(padding))
    }
}

/**
 * Reusable form body (fields + save button), shared by the pushed edit screen
 * ([BillingFormScreen]) and the [rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet]-hosted
 * create flow wired up in `BillingNavGraph`.
 */
@Composable
fun BillingFormContent(state: BillingFormUiState, vm: BillingFormViewModel, modifier: Modifier = Modifier) {
    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(horizontal = Spacing.xxl, vertical = Spacing.lg),
        verticalArrangement = Arrangement.spacedBy(Spacing.lg),
    ) {
        item { BoundSection(state, vm) }
        item { BuyerSection(state, vm) }
        item { LinesSection(state, vm) }
        item { TotalsSection(state) }
        if (state.error != null) {
            item { Text(state.error.orEmpty(), color = AppColors.danger) }
        }
        item {
            Button(
                onClick = vm::save,
                enabled = !state.isSaving,
                modifier = Modifier.fillMaxWidth().height(54.dp),
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = AppColors.hero,
                    contentColor = AppColors.onHero,
                    disabledContainerColor = AppColors.cardAlt,
                    disabledContentColor = AppColors.textSecondary,
                ),
            ) {
                if (state.isSaving) {
                    CircularProgressIndicator(modifier = Modifier.size(20.dp), color = AppColors.onHero, strokeWidth = 2.dp)
                } else {
                    Text(
                        stringResource(if (state.invoiceId != null) R.string.billing_save_changes else R.string.billing_save_draft),
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
        item { Spacer(Modifier.height(NavBarClearance)) }
    }
}

/**
 * Create-flow content, hosted by the caller's [rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet].
 * Deliberately NOT [BillingFormContent] (that one is a `LazyColumn`, sized for the pushed
 * [BillingFormScreen]'s bounded [Scaffold] slot) — [AdminBottomSheet] already wraps its
 * `content` in its own `Column.verticalScroll(...)`, and a `LazyColumn` requires bounded
 * height, so nesting it in that unbounded-height scrolling column would crash at layout
 * time. The form is a small fixed set of sections (not a long dynamic list), so a plain
 * `Column` here is both correct and cheap.
 */
@Composable
fun BillingFormSheetContent(
    onSaved: () -> Unit,
    vm: BillingFormViewModel = hiltViewModel(),
) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(state.saved) {
        if (state.saved) onSaved()
    }

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(Spacing.lg),
    ) {
        rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
            icon = Icons.Filled.Receipt,
            title = stringResource(if (state.invoiceId != null) R.string.billing_form_edit_title else R.string.billing_form_new_title),
            subtitle = stringResource(R.string.billing_form_sheet_subtitle),
        )
        BoundSection(state, vm)
        BuyerSection(state, vm)
        LinesSection(state, vm)
        TotalsSection(state)
        if (state.error != null) {
            Text(state.error.orEmpty(), color = AppColors.danger)
        }
        Button(
            onClick = vm::save,
            enabled = !state.isSaving,
            modifier = Modifier.fillMaxWidth().height(54.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = AppColors.hero,
                contentColor = AppColors.onHero,
                disabledContainerColor = AppColors.cardAlt,
                disabledContentColor = AppColors.textSecondary,
            ),
        ) {
            if (state.isSaving) {
                CircularProgressIndicator(modifier = Modifier.size(20.dp), color = AppColors.onHero, strokeWidth = 2.dp)
            } else {
                Text(
                    stringResource(if (state.invoiceId != null) R.string.billing_save_changes else R.string.billing_save_draft),
                    fontWeight = FontWeight.Bold,
                )
            }
        }
    }
}

@Composable
private fun SectionCard(title: String, content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .padding(Spacing.lg),
    ) {
        Text(title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
        Spacer(Modifier.height(Spacing.sm))
        content()
    }
}

@Composable
private fun FormField(label: String, value: String, onValueChange: (String) -> Unit, icon: ImageVector? = null) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        leadingIcon = icon?.let { { Icon(it, contentDescription = null, tint = AppColors.textSecondary) } },
        singleLine = true,
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth().padding(top = Spacing.sm),
        colors = formTextFieldColors(),
    )
}

@Composable
private fun BoundSection(state: BillingFormUiState, vm: BillingFormViewModel) {
    SectionCard(stringResource(R.string.billing_section_institution_plan)) {
        var boundTypeExpanded by remember { mutableStateOf(false) }
        val facultyLabel = stringResource(R.string.common_faculty)
        val universityLabel = stringResource(R.string.common_university)
        ExposedDropdownMenuBox(expanded = boundTypeExpanded, onExpandedChange = { boundTypeExpanded = it }) {
            OutlinedTextField(
                value = if (state.boundType == BillingCreateDraftRequest.BoundType.faculty) facultyLabel else universityLabel,
                onValueChange = {},
                readOnly = true,
                label = { Text(stringResource(R.string.billing_bound_type_label)) },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = boundTypeExpanded) },
                shape = RoundedCornerShape(16.dp),
                colors = formTextFieldColors(),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = Spacing.sm)
                    .menuAnchor(MenuAnchorType.PrimaryNotEditable),
            )
            ExposedDropdownMenu(expanded = boundTypeExpanded, onDismissRequest = { boundTypeExpanded = false }) {
                DropdownMenuItem(text = { Text(facultyLabel) }, onClick = { vm.onBoundTypeChange(BillingCreateDraftRequest.BoundType.faculty); boundTypeExpanded = false })
                DropdownMenuItem(text = { Text(universityLabel) }, onClick = { vm.onBoundTypeChange(BillingCreateDraftRequest.BoundType.university); boundTypeExpanded = false })
            }
        }

        FormField(stringResource(R.string.billing_bound_id_label), state.boundId, vm::onBoundIdChange, icon = Icons.Filled.Tag)

        var planExpanded by remember { mutableStateOf(false) }
        ExposedDropdownMenuBox(expanded = planExpanded, onExpandedChange = { planExpanded = it }) {
            OutlinedTextField(
                value = state.plan.value,
                onValueChange = {},
                readOnly = true,
                label = { Text(stringResource(R.string.common_plan_label)) },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = planExpanded) },
                shape = RoundedCornerShape(16.dp),
                colors = formTextFieldColors(),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = Spacing.sm)
                    .menuAnchor(MenuAnchorType.PrimaryNotEditable),
            )
            ExposedDropdownMenu(expanded = planExpanded, onDismissRequest = { planExpanded = false }) {
                BillingCreateDraftRequest.Plan.entries.forEach { plan ->
                    DropdownMenuItem(text = { Text(plan.value) }, onClick = { vm.onPlanChange(plan); planExpanded = false })
                }
            }
        }

        FormField(stringResource(R.string.billing_duration_days_label), state.durationDays, vm::onDurationDaysChange, icon = Icons.Filled.Schedule)
        FormField(stringResource(R.string.billing_vat_rate_label), state.vatRateBps, vm::onVatRateBpsChange, icon = Icons.Filled.Percent)
    }
}

@Composable
private fun BuyerSection(state: BillingFormUiState, vm: BillingFormViewModel) {
    SectionCard(stringResource(R.string.billing_section_buyer)) {
        FormField(stringResource(R.string.billing_buyer_name_label), state.buyerName, vm::onBuyerNameChange, icon = Icons.Filled.Business)
        FormField(stringResource(R.string.billing_buyer_legal_name_label), state.buyerLegalName, vm::onBuyerLegalNameChange, icon = Icons.Filled.Business)
        FormField(stringResource(R.string.billing_buyer_address_label), state.buyerAddress, vm::onBuyerAddressChange, icon = Icons.Filled.LocationOn)
        FormField(stringResource(R.string.billing_buyer_city_label), state.buyerCity, vm::onBuyerCityChange, icon = Icons.Filled.LocationCity)
        FormField(stringResource(R.string.billing_buyer_country_label), state.buyerCountry, vm::onBuyerCountryChange, icon = Icons.Filled.Public)
        FormField(stringResource(R.string.billing_buyer_pib_label), state.buyerPib, vm::onBuyerPibChange, icon = Icons.Filled.Tag)
        FormField(stringResource(R.string.billing_buyer_vat_id_label), state.buyerVatId, vm::onBuyerVatIdChange, icon = Icons.Filled.Tag)
        FormField(stringResource(R.string.billing_buyer_registration_no_label), state.buyerRegistrationNo, vm::onBuyerRegistrationNoChange, icon = Icons.Filled.Tag)
        FormField(stringResource(R.string.common_email_label), state.buyerEmail, vm::onBuyerEmailChange, icon = Icons.Filled.Email)
    }
}

@Composable
private fun LinesSection(state: BillingFormUiState, vm: BillingFormViewModel) {
    SectionCard(stringResource(R.string.billing_lines_section_title)) {
        state.lines.forEachIndexed { index, line ->
            Row(modifier = Modifier.fillMaxWidth().padding(top = if (index == 0) 0.dp else Spacing.md)) {
                Column(modifier = Modifier.weight(1f)) {
                    FormField(stringResource(R.string.billing_line_description_label), line.description, { vm.updateLine(index, line.copy(description = it)) }, icon = Icons.Filled.Description)
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        OutlinedTextField(
                            value = line.quantity,
                            onValueChange = { vm.updateLine(index, line.copy(quantity = it.filter(Char::isDigit))) },
                            label = { Text(stringResource(R.string.billing_line_quantity_label)) },
                            leadingIcon = { Icon(Icons.Filled.Numbers, contentDescription = null, tint = AppColors.textSecondary) },
                            singleLine = true,
                            shape = RoundedCornerShape(16.dp),
                            colors = formTextFieldColors(),
                            modifier = Modifier.weight(1f).padding(top = Spacing.sm),
                        )
                        OutlinedTextField(
                            value = line.unitPriceMajor,
                            onValueChange = { vm.updateLine(index, line.copy(unitPriceMajor = it)) },
                            label = { Text(stringResource(R.string.billing_line_price_label)) },
                            leadingIcon = { Icon(Icons.Filled.AttachMoney, contentDescription = null, tint = AppColors.textSecondary) },
                            singleLine = true,
                            shape = RoundedCornerShape(16.dp),
                            colors = formTextFieldColors(),
                            modifier = Modifier.weight(1f).padding(top = Spacing.sm),
                        )
                    }
                }
                IconButton(onClick = { vm.removeLine(index) }, modifier = Modifier.padding(top = Spacing.sm)) {
                    Icon(Icons.Filled.Delete, contentDescription = stringResource(R.string.billing_remove_line), tint = AppColors.danger)
                }
            }
            if (index != state.lines.lastIndex) {
                HorizontalDivider(modifier = Modifier.padding(top = Spacing.md), color = AppColors.border)
            }
        }
        OutlinedButton(
            onClick = vm::addLine,
            modifier = Modifier.fillMaxWidth().padding(top = Spacing.md),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, AppColors.border),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.textPrimary),
        ) {
            Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.padding(end = Spacing.sm))
            Text(stringResource(R.string.billing_add_line), fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun TotalsSection(state: BillingFormUiState) {
    SectionCard(stringResource(R.string.billing_totals_section_title)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(stringResource(R.string.billing_subtotal_label), color = AppColors.textSecondary, style = MaterialTheme.typography.bodyMedium)
            Text(formatMinor(state.subtotalMinor, "RSD"), color = AppColors.textPrimary, style = MaterialTheme.typography.bodyMedium)
        }
        Spacer(Modifier.height(Spacing.xs))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(stringResource(R.string.billing_vat_label), color = AppColors.textSecondary, style = MaterialTheme.typography.bodyMedium)
            Text(formatMinor(state.vatMinor, "RSD"), color = AppColors.textPrimary, style = MaterialTheme.typography.bodyMedium)
        }
        Spacer(Modifier.height(Spacing.sm))
        HorizontalDivider(color = AppColors.border)
        Spacer(Modifier.height(Spacing.sm))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(stringResource(R.string.billing_total_label), fontWeight = FontWeight.Bold, color = AppColors.textPrimary, style = MaterialTheme.typography.titleLarge)
            Text(formatMinor(state.totalMinor, "RSD"), fontWeight = FontWeight.Bold, color = AppColors.hero, style = MaterialTheme.typography.titleLarge)
        }
    }
}
