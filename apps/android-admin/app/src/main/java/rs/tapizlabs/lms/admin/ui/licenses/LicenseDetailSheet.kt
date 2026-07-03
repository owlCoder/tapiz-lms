package rs.tapizlabs.lms.admin.ui.licenses

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Notes
import androidx.compose.material.icons.filled.Autorenew
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Numbers
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Upgrade
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.AdminConfirmDialog
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.LicenseAdminIssueRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner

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

private data class SheetAction(val key: String, val label: String, val icon: ImageVector)

/** Bottom sheet with the full set of admin actions for a single license. */
@Composable
fun LicenseDetailSheet(license: LicenseAdminList200ResponseInner, vm: LicenseViewModel) {
    var activeAction by rememberSaveable { mutableStateOf<String?>(null) }
    val clipboard = LocalClipboardManager.current

    AdminBottomSheet(visible = true, onDismissRequest = { vm.select(null) }) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    license.key,
                    style = MaterialTheme.typography.titleMedium,
                    fontFamily = FontFamily.Monospace,
                    color = AppColors.textPrimary,
                    modifier = Modifier.weight(1f),
                )
                IconButton(onClick = { clipboard.setText(AnnotatedString(license.key)) }) {
                    Icon(Icons.Filled.ContentCopy, contentDescription = stringResource(R.string.licenses_copy_key_cd), tint = AppColors.hero, modifier = Modifier.size(20.dp))
                }
            }
            Text(
                "${license.plan.name.replaceFirstChar { it.uppercase() }} · ${statusLabelPublic(license.status)}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            license.boundName?.let {
                Text(it, style = MaterialTheme.typography.bodySmall, color = AppColors.textSecondary)
            }
            license.notes?.let {
                Spacer(Modifier.height(8.dp))
                Text(stringResource(R.string.licenses_notes_line, it), style = MaterialTheme.typography.bodySmall, color = AppColors.textSecondary)
            }

            Spacer(Modifier.height(16.dp))

            val sendLabel = stringResource(R.string.licenses_action_send)
            val revokeLabel = stringResource(R.string.licenses_action_revoke)
            val reactivateLabel = stringResource(R.string.licenses_action_reactivate)
            val deactivateLabel = stringResource(R.string.licenses_action_deactivate)
            val extendLabel = stringResource(R.string.licenses_action_extend)
            val upgradeLabel = stringResource(R.string.licenses_action_upgrade)
            val actions = buildList {
                add(SheetAction("send", sendLabel, Icons.Filled.Send))
                add(SheetAction("revoke", revokeLabel, Icons.Filled.Block))
                if (license.status == LicenseAdminList200ResponseInner.Status.deactivated) {
                    add(SheetAction("reactivate", reactivateLabel, Icons.Filled.CheckCircle))
                } else {
                    add(SheetAction("deactivate", deactivateLabel, Icons.Filled.Block))
                }
                add(SheetAction("extend", extendLabel, Icons.Filled.Schedule))
                add(SheetAction("upgrade", upgradeLabel, Icons.Filled.Upgrade))
            }

            actions.chunked(2).forEach { row ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    row.forEach { action ->
                        OutlinedButton(
                            onClick = { activeAction = action.key },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.hero),
                        ) {
                            Icon(action.icon, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text(action.label, maxLines = 1)
                        }
                    }
                    if (row.size == 1) Spacer(Modifier.weight(1f))
                }
                Spacer(Modifier.height(8.dp))
            }
        }
    }

    when (activeAction) {
        "send" -> SimpleInputDialog(
            title = stringResource(R.string.licenses_send_dialog_title),
            label = stringResource(R.string.licenses_send_email_label),
            confirmLabel = stringResource(R.string.licenses_action_send),
            icon = Icons.Filled.Email,
            onDismiss = { activeAction = null },
            onConfirm = { value -> vm.send(license.id, value.ifBlank { null }) { activeAction = null } },
        )
        "revoke" -> SimpleInputDialog(
            title = stringResource(R.string.licenses_revoke_dialog_title),
            label = stringResource(R.string.licenses_revoke_reason_label),
            confirmLabel = stringResource(R.string.licenses_action_revoke),
            destructive = true,
            icon = Icons.AutoMirrored.Filled.Notes,
            onDismiss = { activeAction = null },
            onConfirm = { value -> vm.revoke(license.id, value.ifBlank { null }) { activeAction = null } },
        )
        "deactivate" -> ConfirmDialog(
            title = stringResource(R.string.licenses_deactivate_dialog_title),
            message = stringResource(R.string.licenses_deactivate_confirm_message, license.key),
            confirmLabel = stringResource(R.string.licenses_action_deactivate),
            onDismiss = { activeAction = null },
            onConfirm = { vm.deactivate(license.id) { activeAction = null } },
        )
        "reactivate" -> ConfirmDialog(
            title = stringResource(R.string.licenses_reactivate_dialog_title),
            message = stringResource(R.string.licenses_reactivate_confirm_message, license.key),
            confirmLabel = stringResource(R.string.licenses_action_reactivate),
            onDismiss = { activeAction = null },
            onConfirm = { vm.reactivate(license.id) { activeAction = null } },
        )
        "extend" -> ExtendDialog(
            onDismiss = { activeAction = null },
            onConfirm = { addDays -> vm.extend(license.id, addDays, null) { activeAction = null } },
        )
        "upgrade" -> LicenseIssueDialog(
            title = stringResource(R.string.licenses_upgrade_dialog_title),
            initialPlan = null,
            onDismiss = { activeAction = null },
            onConfirm = { body -> vm.upgrade(license.id, body) { activeAction = null } },
            inProgress = false,
            error = null,
        )
    }
}

@Composable
private fun statusLabelPublic(status: LicenseAdminList200ResponseInner.Status): String = when (status) {
    LicenseAdminList200ResponseInner.Status.unused -> stringResource(R.string.license_status_unused)
    LicenseAdminList200ResponseInner.Status.active -> stringResource(R.string.license_status_active)
    LicenseAdminList200ResponseInner.Status.revoked -> stringResource(R.string.license_status_revoked)
    LicenseAdminList200ResponseInner.Status.expired -> stringResource(R.string.license_status_expired)
    LicenseAdminList200ResponseInner.Status.deactivated -> stringResource(R.string.license_status_deactivated)
}

@Composable
private fun SimpleInputDialog(
    title: String,
    label: String,
    confirmLabel: String,
    destructive: Boolean = false,
    icon: ImageVector? = null,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit,
) {
    var value by rememberSaveable { mutableStateOf("") }
    AdminConfirmDialog(visible = true, onDismissRequest = onDismiss) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.md))
            OutlinedTextField(
                value = value,
                onValueChange = { value = it },
                label = { Text(label) },
                leadingIcon = icon?.let { { Icon(it, contentDescription = null, tint = AppColors.textSecondary) } },
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(onClick = onDismiss, colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary), modifier = Modifier.weight(1f)) {
                    Text(stringResource(R.string.common_cancel))
                }
                Button(
                    onClick = { onConfirm(value) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = if (destructive) {
                        ButtonDefaults.buttonColors(containerColor = AppColors.danger.copy(alpha = 0.16f), contentColor = AppColors.danger)
                    } else {
                        ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero)
                    },
                ) { Text(confirmLabel, fontWeight = FontWeight.Bold) }
            }
        }
    }
}

@Composable
private fun ConfirmDialog(title: String, message: String, confirmLabel: String, onDismiss: () -> Unit, onConfirm: () -> Unit) {
    AdminConfirmDialog(visible = true, onDismissRequest = onDismiss) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.sm))
            Text(message, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(onClick = onDismiss, colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary), modifier = Modifier.weight(1f)) {
                    Text(stringResource(R.string.common_cancel))
                }
                Button(
                    onClick = onConfirm,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                ) { Text(confirmLabel, fontWeight = FontWeight.Bold) }
            }
        }
    }
}

@Composable
private fun ExtendDialog(onDismiss: () -> Unit, onConfirm: (Int?) -> Unit) {
    var days by rememberSaveable { mutableStateOf("30") }
    AdminConfirmDialog(visible = true, onDismissRequest = onDismiss) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.licenses_extend_dialog_title), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.md))
            OutlinedTextField(
                value = days,
                onValueChange = { days = it.filter(Char::isDigit) },
                label = { Text(stringResource(R.string.licenses_extend_days_label)) },
                leadingIcon = { Icon(Icons.Filled.Schedule, contentDescription = null, tint = AppColors.textSecondary) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(onClick = onDismiss, colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary), modifier = Modifier.weight(1f)) {
                    Text(stringResource(R.string.common_cancel))
                }
                Button(
                    onClick = { onConfirm(days.toIntOrNull()) },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                ) { Text(stringResource(R.string.licenses_action_extend), fontWeight = FontWeight.Bold) }
            }
        }
    }
}

/**
 * Reusable field content (no dialog/sheet chrome) for both "issue new" and "upgrade"
 * (same request shape). Wrapped in [rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet] by
 * both [LicenseIssueDialog] (nested "upgrade" call site inside an already-open
 * [LicenseDetailSheet]) and [LicenseIssueSheet] (top-level "create new license" flow).
 */
@Composable
private fun LicenseIssueFormFields(
    initialPlan: LicenseAdminIssueRequest.Plan?,
    error: String?,
    plan: LicenseAdminIssueRequest.Plan,
    onPlanChange: (LicenseAdminIssueRequest.Plan) -> Unit,
    durationDays: String,
    onDurationDaysChange: (String) -> Unit,
    maxSubjects: String,
    onMaxSubjectsChange: (String) -> Unit,
    issuedToEmail: String,
    onIssuedToEmailChange: (String) -> Unit,
    notes: String,
    onNotesChange: (String) -> Unit,
    isTrial: Boolean,
    onIsTrialChange: (Boolean) -> Unit,
    trialDays: String,
    onTrialDaysChange: (String) -> Unit,
) {
    Column {
        Text(stringResource(R.string.common_plan_label), style = MaterialTheme.typography.labelMedium, color = AppColors.textSecondary)
        Spacer(Modifier.height(6.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            LicenseAdminIssueRequest.Plan.entries.forEach { p ->
                val selected = plan == p
                OutlinedButton(
                    onClick = { onPlanChange(p) },
                    modifier = Modifier.weight(1f),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 4.dp, vertical = 10.dp),
                    colors = if (selected) {
                        ButtonDefaults.outlinedButtonColors(containerColor = AppColors.hero.copy(alpha = 0.16f), contentColor = AppColors.hero)
                    } else {
                        ButtonDefaults.outlinedButtonColors(contentColor = AppColors.textSecondary)
                    },
                ) {
                    Text(
                        p.name,
                        maxLines = 1,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
                    )
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        OutlinedTextField(
            value = durationDays,
            onValueChange = { onDurationDaysChange(it.filter(Char::isDigit)) },
            label = { Text(stringResource(R.string.licenses_duration_days_label)) },
            leadingIcon = { Icon(Icons.Filled.Schedule, contentDescription = null, tint = AppColors.textSecondary) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            shape = RoundedCornerShape(14.dp),
            colors = dialogTextFieldColors(),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(
            value = maxSubjects,
            onValueChange = { onMaxSubjectsChange(it.filter(Char::isDigit)) },
            label = { Text(stringResource(R.string.licenses_max_subjects_label)) },
            leadingIcon = { Icon(Icons.Filled.Numbers, contentDescription = null, tint = AppColors.textSecondary) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            shape = RoundedCornerShape(14.dp),
            colors = dialogTextFieldColors(),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(
            value = issuedToEmail,
            onValueChange = onIssuedToEmailChange,
            label = { Text(stringResource(R.string.licenses_recipient_email_label)) },
            leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null, tint = AppColors.textSecondary) },
            shape = RoundedCornerShape(14.dp),
            colors = dialogTextFieldColors(),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(
            value = notes,
            onValueChange = onNotesChange,
            label = { Text(stringResource(R.string.licenses_notes_label)) },
            leadingIcon = { Icon(Icons.AutoMirrored.Filled.Notes, contentDescription = null, tint = AppColors.textSecondary) },
            shape = RoundedCornerShape(14.dp),
            colors = dialogTextFieldColors(),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(
                checked = isTrial,
                onCheckedChange = onIsTrialChange,
                colors = CheckboxDefaults.colors(checkedColor = AppColors.hero, checkmarkColor = AppColors.onHero),
            )
            Text(stringResource(R.string.licenses_trial_checkbox), color = AppColors.textPrimary)
        }
        if (isTrial) {
            OutlinedTextField(
                value = trialDays,
                onValueChange = { onTrialDaysChange(it.filter(Char::isDigit)) },
                label = { Text(stringResource(R.string.licenses_trial_days_label)) },
                leadingIcon = { Icon(Icons.Filled.Schedule, contentDescription = null, tint = AppColors.textSecondary) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        if (error != null) {
            Spacer(Modifier.height(8.dp))
            Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodySmall)
        }
    }
}

/** Holds the shared mutable form state so both [LicenseIssueDialog] and [LicenseIssueSheet] can reuse [LicenseIssueFormFields]. */
@Composable
private fun rememberLicenseIssueFormState(initialPlan: LicenseAdminIssueRequest.Plan?): LicenseIssueFormState {
    var plan by rememberSaveable { mutableStateOf(initialPlan ?: LicenseAdminIssueRequest.Plan.starter) }
    var durationDays by rememberSaveable { mutableStateOf("365") }
    var maxSubjects by rememberSaveable { mutableStateOf("") }
    var issuedToEmail by rememberSaveable { mutableStateOf("") }
    var notes by rememberSaveable { mutableStateOf("") }
    var isTrial by rememberSaveable { mutableStateOf(false) }
    var trialDays by rememberSaveable { mutableStateOf("14") }
    return LicenseIssueFormState(
        plan = plan,
        onPlanChange = { plan = it },
        durationDays = durationDays,
        onDurationDaysChange = { durationDays = it },
        maxSubjects = maxSubjects,
        onMaxSubjectsChange = { maxSubjects = it },
        issuedToEmail = issuedToEmail,
        onIssuedToEmailChange = { issuedToEmail = it },
        notes = notes,
        onNotesChange = { notes = it },
        isTrial = isTrial,
        onIsTrialChange = { isTrial = it },
        trialDays = trialDays,
        onTrialDaysChange = { trialDays = it },
    )
}

private class LicenseIssueFormState(
    val plan: LicenseAdminIssueRequest.Plan,
    val onPlanChange: (LicenseAdminIssueRequest.Plan) -> Unit,
    val durationDays: String,
    val onDurationDaysChange: (String) -> Unit,
    val maxSubjects: String,
    val onMaxSubjectsChange: (String) -> Unit,
    val issuedToEmail: String,
    val onIssuedToEmailChange: (String) -> Unit,
    val notes: String,
    val onNotesChange: (String) -> Unit,
    val isTrial: Boolean,
    val onIsTrialChange: (Boolean) -> Unit,
    val trialDays: String,
    val onTrialDaysChange: (String) -> Unit,
) {
    fun toRequest(): LicenseAdminIssueRequest = LicenseAdminIssueRequest(
        plan = plan,
        durationDays = durationDays.toIntOrNull(),
        maxSubjects = maxSubjects.toIntOrNull(),
        issuedToEmail = issuedToEmail.ifBlank { null },
        notes = notes.ifBlank { null },
        isTrial = isTrial,
        trialDays = if (isTrial) trialDays.toIntOrNull() else null,
    )
}

/** "Upgrade" presentation: [AdminBottomSheet], nested inside an already-open [LicenseDetailSheet]. */
@Composable
fun LicenseIssueDialog(
    title: String,
    initialPlan: LicenseAdminIssueRequest.Plan? = null,
    onDismiss: () -> Unit,
    onConfirm: (LicenseAdminIssueRequest) -> Unit,
    inProgress: Boolean,
    error: String?,
) {
    val form = rememberLicenseIssueFormState(initialPlan)

    AdminBottomSheet(visible = true, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
                icon = Icons.Filled.Autorenew,
                title = title,
                subtitle = stringResource(R.string.licenses_upgrade_subtitle),

            )
            Spacer(Modifier.height(16.dp))
            LicenseIssueFormFields(
                initialPlan = initialPlan,
                error = error,
                plan = form.plan,
                onPlanChange = form.onPlanChange,
                durationDays = form.durationDays,
                onDurationDaysChange = form.onDurationDaysChange,
                maxSubjects = form.maxSubjects,
                onMaxSubjectsChange = form.onMaxSubjectsChange,
                issuedToEmail = form.issuedToEmail,
                onIssuedToEmailChange = form.onIssuedToEmailChange,
                notes = form.notes,
                onNotesChange = form.onNotesChange,
                isTrial = form.isTrial,
                onIsTrialChange = form.onIsTrialChange,
                trialDays = form.trialDays,
                onTrialDaysChange = form.onTrialDaysChange,
            )
            Spacer(Modifier.height(16.dp))
            Button(
                enabled = !inProgress,
                onClick = { onConfirm(form.toRequest()) },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
            ) {
                if (inProgress) {
                    CircularProgressIndicator(modifier = Modifier.size(18.dp), color = AppColors.onHero, strokeWidth = 2.dp)
                } else {
                    Icon(Icons.Filled.Autorenew, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.common_save), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

/** "Create new license" presentation: [rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet]. */
@Composable
fun LicenseIssueSheet(
    visible: Boolean,
    title: String,
    onDismiss: () -> Unit,
    onConfirm: (LicenseAdminIssueRequest) -> Unit,
    inProgress: Boolean,
    error: String?,
) {
    val form = rememberLicenseIssueFormState(null)

    rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
                icon = Icons.Filled.Autorenew,
                title = title,
                subtitle = stringResource(R.string.licenses_issue_subtitle),

            )
            Spacer(Modifier.height(16.dp))
            LicenseIssueFormFields(
                initialPlan = null,
                error = error,
                plan = form.plan,
                onPlanChange = form.onPlanChange,
                durationDays = form.durationDays,
                onDurationDaysChange = form.onDurationDaysChange,
                maxSubjects = form.maxSubjects,
                onMaxSubjectsChange = form.onMaxSubjectsChange,
                issuedToEmail = form.issuedToEmail,
                onIssuedToEmailChange = form.onIssuedToEmailChange,
                notes = form.notes,
                onNotesChange = form.onNotesChange,
                isTrial = form.isTrial,
                onIsTrialChange = form.onIsTrialChange,
                trialDays = form.trialDays,
                onTrialDaysChange = form.onTrialDaysChange,
            )
            Spacer(Modifier.height(16.dp))
            Button(
                enabled = !inProgress,
                onClick = { onConfirm(form.toRequest()) },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
            ) {
                if (inProgress) {
                    CircularProgressIndicator(modifier = Modifier.size(18.dp), color = AppColors.onHero, strokeWidth = 2.dp)
                } else {
                    Icon(Icons.Filled.Autorenew, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.common_save), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
