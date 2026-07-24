package rs.tapizlabs.lms.ui.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.ManageAccounts
import androidx.compose.material.icons.outlined.Pin
import androidx.compose.material.icons.outlined.PersonRemove
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDangerButton
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.tapizSwitchColors
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Account-security as a bottom-sheet overlay with two tabs — shared by the student
 * and assistant. Tab 1 ("2FA") toggles email 2FA and sets up an authenticator
 * (TOTP). Tab 2 ("Nalog") is the danger zone: deactivate the account. Reuses
 * [SecurityViewModel] (same logic as the old SecurityScreen) and the shared
 * [SheetOverlay] chrome so it inherits the dimmed + blurred backdrop.
 */
@Composable
fun SecurityOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    onDeactivated: () -> Unit,
    vm: SecurityViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val strings = LocalStrings.current
    var tab by remember { mutableIntStateOf(0) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    LaunchedEffect(state.deactivated) { if (state.deactivated) vm.logout(onDeactivated) }

    SheetOverlay(visible = visible, title = strings.securityTitle, onDismiss = onDismiss, heightFraction = 0.86f, icon = Icons.Outlined.Security) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            SegmentedTabs(
                tabs = listOf(
                    SegmentTab(strings.securityTab2fa, Icons.Outlined.Security),
                    SegmentTab(strings.securityTabAccount, Icons.Outlined.ManageAccounts),
                ),
                selectedIndex = tab,
                onSelect = { tab = it },
            )

            if (state.loading) {
                SkeletonList(count = 2)
            } else {
                state.error?.let { ErrorBanner(it) }
                if (tab == 0) TwoFactorTab(state, vm) else AccountTab(state, vm)
            }
        }
    }
}

@Composable
private fun TwoFactorTab(state: SecurityUiState, vm: SecurityViewModel) {
    val strings = LocalStrings.current
    // Email 2FA on/off.
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    if (state.twoFactorEnabled) strings.securityEmail2faOn + (state.method?.let { strings.securityEmail2faMethodFormat(methodLabel(it, strings)) } ?: "") else strings.securityEmail2faOff,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(strings.securityEmail2faDescription, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Switch(
                checked = state.twoFactorEnabled,
                onCheckedChange = { if (it) vm.toggleEmail2fa(true) else vm.disable2fa() },
                enabled = !state.working,
                colors = tapizSwitchColors(),
            )
        }
    }

    // TOTP authenticator.
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.primary)
                Spacer(Modifier.padding(start = 8.dp))
                Text(strings.securityTotpTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            }
            if (state.totpSecret != null) {
                Text(strings.securityTotpSetupInstructions, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                SelectableMono(state.totpSecret!!)
                GlassTextField(state.totpCode, vm::setTotpCode, strings.securityTotpCodeLabel, keyboardType = KeyboardType.Number, leadingIcon = Icons.Outlined.Pin)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    GlassGhostButton(strings.actionCancel, onClick = vm::cancelTotpSetup, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                    GlassButton(strings.securityTotpConfirmAction, onClick = vm::confirmTotpSetup, loading = state.working, loadingText = strings.securityTotpCheckingLabel, icon = Icons.Outlined.Check, modifier = Modifier.weight(1f))
                }
            } else {
                Text(strings.securityTotpDescription, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                GlassButton(strings.securityTotpSetupAction, onClick = vm::startTotpSetup, loading = state.working, loadingText = strings.securityTotpLoadingLabel, icon = Icons.Outlined.QrCode2)
            }
        }
    }

    if (state.recoveryCodes.isNotEmpty()) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(strings.securityRecoveryCodesTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Text(strings.securityRecoveryCodesDescription, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                state.recoveryCodes.forEach { SelectableMono(it) }
            }
        }
    }
}

@Composable
private fun AccountTab(state: SecurityUiState, vm: SecurityViewModel) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (state.showDeactivate) {
                Text(strings.securityDeactivateTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.coral, fontWeight = FontWeight.Bold)
                Text(strings.securityDeactivateConfirmDescription, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                GlassTextField(state.deactivatePassword, vm::setDeactivatePassword, strings.securityPasswordLabel, isPassword = true, leadingIcon = Icons.Outlined.Lock)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    GlassGhostButton(strings.actionCancel, onClick = vm::closeDeactivate, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                    GlassDangerButton(strings.securityDeactivateAction, onClick = vm::confirmDeactivate, loading = state.working, loadingText = strings.securityDeactivateSendingLabel, icon = Icons.Outlined.PersonRemove, modifier = Modifier.weight(1f))
                }
            } else {
                Text(strings.securityDeactivateSectionTitle, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Text(strings.securityDeactivateSectionDescription, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                GlassDangerButton(strings.securityDeactivateSectionTitle, onClick = vm::openDeactivate, icon = Icons.Outlined.PersonRemove)
            }
        }
    }
}

private fun methodLabel(method: String, strings: rs.tapizlabs.lms.ui.i18n.Strings): String = when (method) {
    "totp" -> strings.securityMethodAuthenticator
    "email" -> "email"
    else -> method
}

@Composable
private fun SelectableMono(text: String) {
    // LocalClipboardManager is deprecated in favour of LocalClipboard, whose setClipEntry is a
    // suspend fun — adopting it here means a rememberCoroutineScope + a platform ClipEntry just
    // to copy one string from a non-suspend click handler. The deprecated API is still fully
    // functional on our Compose version, so we keep the simpler call and migrate when the
    // clipboard is next touched for real.
    @Suppress("DEPRECATION")
    val clipboard = LocalClipboardManager.current
    val toast = LocalToast.current
    val strings = LocalStrings.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .clickableNoRipple {
                clipboard.setText(AnnotatedString(text))
                toast.success(strings.securityCopiedToast)
            }
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text,
            style = MaterialTheme.typography.bodyLarge.copy(fontFamily = FontFamily.Monospace),
            color = AppColors.textPrimary,
            modifier = Modifier.weight(1f),
        )
        Spacer(Modifier.padding(start = 10.dp))
        Icon(
            Icons.Outlined.ContentCopy,
            contentDescription = strings.securityCopyDescription,
            tint = AppColors.primary,
            modifier = Modifier.size(18.dp),
        )
    }
}
