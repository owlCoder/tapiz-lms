package rs.tapizlabs.lms.admin.ui.licenses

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
import androidx.compose.material3.ExperimentalMaterial3Api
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.apis.LicenseAdminApi
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner

/** Dark-fintech text-field palette, mirroring the auth flow's `authTextFieldColors`. */
@Composable
private fun adminTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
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

/** Local status pill styled per the invoice/status colour language. */
@Composable
private fun StatusPill(text: String, color: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(color.copy(alpha = 0.15f))
            .padding(horizontal = Spacing.md, vertical = Spacing.xs),
    ) {
        Text(text, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = color)
    }
}

@Composable
private fun statusColor(status: LicenseAdminList200ResponseInner.Status): Color = when (status) {
    LicenseAdminList200ResponseInner.Status.unused -> AppColors.textSecondary
    LicenseAdminList200ResponseInner.Status.active -> AppColors.hero
    LicenseAdminList200ResponseInner.Status.revoked -> AppColors.danger
    LicenseAdminList200ResponseInner.Status.expired -> AppColors.variant
    LicenseAdminList200ResponseInner.Status.deactivated -> AppColors.textSecondary
}

private fun statusLabel(status: LicenseAdminList200ResponseInner.Status): String = when (status) {
    LicenseAdminList200ResponseInner.Status.unused -> "Neiskorišćena"
    LicenseAdminList200ResponseInner.Status.active -> "Aktivna"
    LicenseAdminList200ResponseInner.Status.revoked -> "Opozvana"
    LicenseAdminList200ResponseInner.Status.expired -> "Istekla"
    LicenseAdminList200ResponseInner.Status.deactivated -> "Deaktivirana"
}

private fun filterLabel(status: LicenseAdminApi.StatusLicenseAdminList?): String = when (status) {
    null -> "Sve"
    LicenseAdminApi.StatusLicenseAdminList.unused -> "Neiskorišćena"
    LicenseAdminApi.StatusLicenseAdminList.active -> "Aktivna"
    LicenseAdminApi.StatusLicenseAdminList.revoked -> "Opozvana"
    LicenseAdminApi.StatusLicenseAdminList.expired -> "Istekla"
    LicenseAdminApi.StatusLicenseAdminList.deactivated -> "Deaktivirana"
}

private fun maskKey(key: String): String {
    if (key.length <= 8) return key
    return key.take(4) + "••••" + key.takeLast(4)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LicenseListScreen(vm: LicenseViewModel = hiltViewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showIssueDialog by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        containerColor = Color.Transparent,
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showIssueDialog = true },
                containerColor = AppColors.hero,
                contentColor = AppColors.onHero,
                shape = RoundedCornerShape(18.dp),
            ) {
                Icon(Icons.Filled.Add, contentDescription = "Izdaj novu licencu")
            }
        },
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            Column(modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.xxl)) {
                OutlinedTextField(
                    value = state.search,
                    onValueChange = vm::onSearchChange,
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    placeholder = { Text("Pretraga (ključ, email, ustanova)…") },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                    colors = adminTextFieldColors(),
                    keyboardActions = KeyboardActions(onSearch = { vm.onSearchSubmit() }),
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                )

                Spacer(Modifier.padding(top = Spacing.md))

                Row(
                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
                ) {
                    val options = listOf(null) + LicenseAdminApi.StatusLicenseAdminList.entries
                    options.forEach { opt ->
                        val selected = state.statusFilter == opt
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(999.dp))
                                .background(if (selected) AppColors.hero else AppColors.card)
                                .border(
                                    1.dp,
                                    if (selected) Color.Transparent else AppColors.border,
                                    RoundedCornerShape(999.dp),
                                )
                                .clickable { vm.onStatusFilterChange(opt) }
                                .padding(horizontal = Spacing.lg, vertical = Spacing.sm),
                        ) {
                            Text(
                                filterLabel(opt),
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
                state.isLoading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = AppColors.hero)
                }
                state.error != null -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                    Text(state.error.orEmpty(), color = AppColors.danger)
                }
                state.licenses.isEmpty() -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                    Text("Nema licenci za prikaz.", color = AppColors.textSecondary)
                }
                else -> LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(horizontal = Spacing.xxl, vertical = Spacing.sm),
                    verticalArrangement = Arrangement.spacedBy(Spacing.md),
                ) {
                    items(state.licenses, key = { it.id }) { license ->
                        LicenseRow(license = license, onClick = { vm.select(license) })
                    }
                    item { Spacer(Modifier.padding(top = Spacing.xxxl)) }
                }
            }
        }
    }

    if (showIssueDialog) {
        LicenseIssueDialog(
            title = "Izdaj novu licencu",
            onDismiss = { showIssueDialog = false },
            onConfirm = { body ->
                vm.issue(body) { ok -> if (ok) showIssueDialog = false }
            },
            inProgress = state.actionInProgress,
            error = state.actionError,
        )
    }

    state.selected?.let { license ->
        LicenseDetailSheet(license = license, vm = vm)
    }
}

@Composable
private fun LicenseRow(license: LicenseAdminList200ResponseInner, onClick: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .clickable(onClick = onClick)
            .padding(Spacing.lg),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                maskKey(license.key),
                style = MaterialTheme.typography.bodyLarge,
                fontFamily = FontFamily.Monospace,
                color = AppColors.textPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f),
            )
            Spacer(Modifier.padding(start = Spacing.sm))
            StatusPill(text = statusLabel(license.status), color = statusColor(license.status))
        }
        Spacer(Modifier.padding(top = Spacing.sm))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(
                license.plan.name.replaceFirstChar { it.uppercase() },
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.hero,
                fontWeight = FontWeight.SemiBold,
            )
            Text(
                license.boundName ?: "Nije vezana",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}
