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
import androidx.compose.material.icons.outlined.ManageAccounts
import androidx.compose.material.icons.outlined.PersonRemove
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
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
    var tab by remember { mutableIntStateOf(0) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    LaunchedEffect(state.deactivated) { if (state.deactivated) vm.logout(onDeactivated) }

    SheetOverlay(visible = visible, title = "Bezbednost", onDismiss = onDismiss, heightFraction = 0.86f) {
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
                    SegmentTab("2FA", Icons.Outlined.Security),
                    SegmentTab("Nalog", Icons.Outlined.ManageAccounts),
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
    // Email 2FA on/off.
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    if (state.twoFactorEnabled) "Uključena" + (state.method?.let { " (${methodLabel(it)})" } ?: "") else "Isključena",
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Text("Email kod uz lozinku pri prijavi.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Switch(
                checked = state.twoFactorEnabled,
                onCheckedChange = { if (it) vm.toggleEmail2fa(true) else vm.disable2fa() },
                enabled = !state.working,
                colors = SwitchDefaults.colors(checkedTrackColor = AppColors.primary),
            )
        }
    }

    // TOTP authenticator.
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.primary)
                Spacer(Modifier.padding(start = 8.dp))
                Text("Authenticator app (TOTP)", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            }
            if (state.totpSecret != null) {
                Text("Unesi ovaj ključ u svoju authenticator aplikaciju, pa potvrdi kodom:", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                SelectableMono(state.totpSecret!!)
                GlassTextField(state.totpCode, vm::setTotpCode, "6-cifreni kod", keyboardType = KeyboardType.Number)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    GlassGhostButton("Otkaži", onClick = vm::cancelTotpSetup, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                    GlassButton("Potvrdi", onClick = vm::confirmTotpSetup, loading = state.working, loadingText = "Provera…", icon = Icons.Outlined.Check, modifier = Modifier.weight(1f))
                }
            } else {
                Text("Sigurnije od email koda — kodovi se generišu u aplikaciji.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                GlassButton("Podesi authenticator", onClick = vm::startTotpSetup, loading = state.working, loadingText = "Učitavanje…", icon = Icons.Outlined.QrCode2)
            }
        }
    }

    if (state.recoveryCodes.isNotEmpty()) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Rezervni kodovi", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Text("Sačuvaj ih na sigurno — svaki radi jednom ako izgubiš pristup.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                state.recoveryCodes.forEach { SelectableMono(it) }
            }
        }
    }
}

@Composable
private fun AccountTab(state: SecurityUiState, vm: SecurityViewModel) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (state.showDeactivate) {
                Text("Deaktivacija naloga", style = MaterialTheme.typography.titleMedium, color = AppColors.coral, fontWeight = FontWeight.Bold)
                Text("Potvrdi lozinkom. Nakon deaktivacije bićeš odjavljen.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                GlassTextField(state.deactivatePassword, vm::setDeactivatePassword, "Lozinka", isPassword = true)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    GlassGhostButton("Odustani", onClick = vm::closeDeactivate, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                    GlassButton("Deaktiviraj", onClick = vm::confirmDeactivate, loading = state.working, loadingText = "Slanje…", icon = Icons.Outlined.PersonRemove, modifier = Modifier.weight(1f))
                }
            } else {
                Text("Deaktiviraj nalog", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Text("Tvoji podaci se zadržavaju, ali se ne možeš prijaviti dok ga fakultet ponovo ne aktivira.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                GlassGhostButton("Deaktiviraj nalog", onClick = vm::openDeactivate, icon = Icons.Outlined.PersonRemove)
            }
        }
    }
}

private fun methodLabel(method: String): String = when (method) {
    "totp" -> "authenticator"
    "email" -> "email"
    else -> method
}

@Composable
private fun SelectableMono(text: String) {
    val clipboard = LocalClipboardManager.current
    val toast = LocalToast.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(AppColors.cardSubtle)
            .clickableNoRipple {
                clipboard.setText(AnnotatedString(text))
                toast.success("Kopirano")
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
            contentDescription = "Kopiraj",
            tint = AppColors.primary,
            modifier = Modifier.size(18.dp),
        )
    }
}
