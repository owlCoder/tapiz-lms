package rs.tapizlabs.lms.admin.ui.licenses

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlms.sdk.generated.models.LicenseAdminIssueRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner

/** Bottom sheet with the full set of admin actions for a single license. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LicenseDetailSheet(license: LicenseAdminList200ResponseInner, vm: LicenseViewModel) {
    var activeAction by rememberSaveable { mutableStateOf<String?>(null) }

    ModalBottomSheet(onDismissRequest = { vm.select(null) }, containerColor = AppColors.card) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
        ) {
            Text(license.key, style = MaterialTheme.typography.titleMedium, fontFamily = FontFamily.Monospace, color = AppColors.textPrimary)
            Text(
                "${license.plan.name.replaceFirstChar { it.uppercase() }} · ${statusLabelPublic(license.status)}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            license.boundName?.let {
                Text(it, style = MaterialTheme.typography.bodySmall, color = AppColors.textSecondary)
            }
            license.notes?.let {
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
                Text("Napomena: $it", style = MaterialTheme.typography.bodySmall, color = AppColors.textSecondary)
            }

            androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 16.dp))

            val actions = buildList {
                add("send" to "Pošalji")
                add("revoke" to "Opozovi")
                if (license.status == LicenseAdminList200ResponseInner.Status.deactivated) {
                    add("reactivate" to "Reaktiviraj")
                } else {
                    add("deactivate" to "Deaktiviraj")
                }
                add("extend" to "Produži")
                add("upgrade" to "Nadogradi")
            }

            actions.chunked(2).forEach { row ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    row.forEach { (key, label) ->
                        OutlinedButton(
                            onClick = { activeAction = key },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.primary),
                        ) { Text(label) }
                    }
                    if (row.size == 1) androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
                }
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
            }

            TextButton(onClick = { vm.select(null) }, modifier = Modifier.fillMaxWidth()) {
                Text("Zatvori", color = AppColors.textSecondary)
            }
        }
    }

    when (activeAction) {
        "send" -> SimpleInputDialog(
            title = "Pošalji licencu",
            label = "Email primaoca (opciono, podrazumevano issuedToEmail)",
            confirmLabel = "Pošalji",
            onDismiss = { activeAction = null },
            onConfirm = { value -> vm.send(license.id, value.ifBlank { null }) { activeAction = null } },
        )
        "revoke" -> SimpleInputDialog(
            title = "Opozovi licencu",
            label = "Razlog (opciono)",
            confirmLabel = "Opozovi",
            destructive = true,
            onDismiss = { activeAction = null },
            onConfirm = { value -> vm.revoke(license.id, value.ifBlank { null }) { activeAction = null } },
        )
        "deactivate" -> ConfirmDialog(
            title = "Deaktiviraj licencu",
            message = "Licenca ${license.key} će biti deaktivirana.",
            confirmLabel = "Deaktiviraj",
            onDismiss = { activeAction = null },
            onConfirm = { vm.deactivate(license.id) { activeAction = null } },
        )
        "reactivate" -> ConfirmDialog(
            title = "Reaktiviraj licencu",
            message = "Licenca ${license.key} će biti ponovo aktivirana.",
            confirmLabel = "Reaktiviraj",
            onDismiss = { activeAction = null },
            onConfirm = { vm.reactivate(license.id) { activeAction = null } },
        )
        "extend" -> ExtendDialog(
            onDismiss = { activeAction = null },
            onConfirm = { addDays -> vm.extend(license.id, addDays, null) { activeAction = null } },
        )
        "upgrade" -> LicenseIssueDialog(
            title = "Nadogradi licencu",
            initialPlan = null,
            onDismiss = { activeAction = null },
            onConfirm = { body -> vm.upgrade(license.id, body) { activeAction = null } },
            inProgress = false,
            error = null,
        )
    }
}

private fun statusLabelPublic(status: LicenseAdminList200ResponseInner.Status): String = when (status) {
    LicenseAdminList200ResponseInner.Status.unused -> "Neiskorišćena"
    LicenseAdminList200ResponseInner.Status.active -> "Aktivna"
    LicenseAdminList200ResponseInner.Status.revoked -> "Opozvana"
    LicenseAdminList200ResponseInner.Status.expired -> "Istekla"
    LicenseAdminList200ResponseInner.Status.deactivated -> "Deaktivirana"
}

@Composable
private fun SimpleInputDialog(
    title: String,
    label: String,
    confirmLabel: String,
    destructive: Boolean = false,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit,
) {
    var value by rememberSaveable { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            OutlinedTextField(value = value, onValueChange = { value = it }, label = { Text(label) }, modifier = Modifier.fillMaxWidth())
        },
        confirmButton = {
            Button(
                onClick = { onConfirm(value) },
                colors = if (destructive) ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error) else ButtonDefaults.buttonColors(),
            ) { Text(confirmLabel) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži") } },
    )
}

@Composable
private fun ConfirmDialog(title: String, message: String, confirmLabel: String, onDismiss: () -> Unit, onConfirm: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = { Text(message) },
        confirmButton = { Button(onClick = onConfirm) { Text(confirmLabel) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži") } },
    )
}

@Composable
private fun ExtendDialog(onDismiss: () -> Unit, onConfirm: (Int?) -> Unit) {
    var days by rememberSaveable { mutableStateOf("30") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Produži licencu") },
        text = {
            OutlinedTextField(
                value = days,
                onValueChange = { days = it.filter(Char::isDigit) },
                label = { Text("Broj dana") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                modifier = Modifier.fillMaxWidth(),
            )
        },
        confirmButton = { Button(onClick = { onConfirm(days.toIntOrNull()) }) { Text("Produži") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži") } },
    )
}

/** Shared form for both "issue new" and "upgrade" (same request shape). */
@Composable
fun LicenseIssueDialog(
    title: String,
    initialPlan: LicenseAdminIssueRequest.Plan? = null,
    onDismiss: () -> Unit,
    onConfirm: (LicenseAdminIssueRequest) -> Unit,
    inProgress: Boolean,
    error: String?,
) {
    var plan by rememberSaveable { mutableStateOf(initialPlan ?: LicenseAdminIssueRequest.Plan.starter) }
    var durationDays by rememberSaveable { mutableStateOf("365") }
    var maxSubjects by rememberSaveable { mutableStateOf("") }
    var issuedToEmail by rememberSaveable { mutableStateOf("") }
    var notes by rememberSaveable { mutableStateOf("") }
    var isTrial by rememberSaveable { mutableStateOf(false) }
    var trialDays by rememberSaveable { mutableStateOf("14") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                Text("Plan", style = MaterialTheme.typography.labelMedium, color = AppColors.textSecondary)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    LicenseAdminIssueRequest.Plan.entries.forEach { p ->
                        OutlinedButton(
                            onClick = { plan = p },
                            colors = if (plan == p) ButtonDefaults.outlinedButtonColors(containerColor = AppColors.mintTint) else ButtonDefaults.outlinedButtonColors(),
                        ) { Text(p.name) }
                    }
                }
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 10.dp))
                OutlinedTextField(
                    value = durationDays,
                    onValueChange = { durationDays = it.filter(Char::isDigit) },
                    label = { Text("Trajanje (dana)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                )
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
                OutlinedTextField(
                    value = maxSubjects,
                    onValueChange = { maxSubjects = it.filter(Char::isDigit) },
                    label = { Text("Maks. predmeta (opciono)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                )
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
                OutlinedTextField(
                    value = issuedToEmail,
                    onValueChange = { issuedToEmail = it },
                    label = { Text("Email primaoca (opciono)") },
                    modifier = Modifier.fillMaxWidth(),
                )
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Napomena (opciono)") },
                    modifier = Modifier.fillMaxWidth(),
                )
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
                Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    androidx.compose.material3.Checkbox(checked = isTrial, onCheckedChange = { isTrial = it })
                    Text("Probna licenca")
                }
                if (isTrial) {
                    OutlinedTextField(
                        value = trialDays,
                        onValueChange = { trialDays = it.filter(Char::isDigit) },
                        label = { Text("Trajanje probe (dana)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                if (error != null) {
                    androidx.compose.foundation.layout.Spacer(Modifier.padding(top = 8.dp))
                    Text(error, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = {
            Button(
                enabled = !inProgress,
                onClick = {
                    onConfirm(
                        LicenseAdminIssueRequest(
                            plan = plan,
                            durationDays = durationDays.toIntOrNull(),
                            maxSubjects = maxSubjects.toIntOrNull(),
                            issuedToEmail = issuedToEmail.ifBlank { null },
                            notes = notes.ifBlank { null },
                            isTrial = isTrial,
                            trialDays = if (isTrial) trialDays.toIntOrNull() else null,
                        ),
                    )
                },
            ) {
                if (inProgress) CircularProgressIndicator(modifier = Modifier.padding(2.dp)) else Text("Sačuvaj")
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži") } },
    )
}
