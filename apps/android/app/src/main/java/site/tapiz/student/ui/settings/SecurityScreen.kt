package site.tapiz.student.ui.settings

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DeleteForever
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.theme.AppColors
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close

@Composable
fun SecurityScreen(
    onBack: () -> Unit,
    onDeactivated: () -> Unit,
    vm: SecurityViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    LaunchedEffect(state.message) {
        state.message?.let { Toast.makeText(context, it, Toast.LENGTH_SHORT).show(); vm.consumeMessage() }
    }
    LaunchedEffect(state.deactivated) { if (state.deactivated) vm.logout(onDeactivated) }

    LazyColumn(
        modifier = Modifier.fillMaxSize().imePadding(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = "Sigurnost") }

        if (state.loading) {
            item { SkeletonList(count = 2) }
            return@LazyColumn
        }

        state.error?.let { item { ErrorBanner(it) } }

        // ── Two-factor ────────────────────────────────────────────────────────
        item { SectionHeader("Dvofaktorska zaštita (2FA)", Icons.Outlined.Security) }
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(
                                if (state.twoFactorEnabled) "Uključena" + (state.method?.let { " (${methodLabel(it)})" } ?: "") else "Isključena",
                                style = MaterialTheme.typography.titleMedium,
                                color = AppColors.textPrimary,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                "Email kod uz lozinku pri prijavi.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                        }
                        // The switch covers email 2FA on/off; TOTP has its own setup.
                        Switch(
                            checked = state.twoFactorEnabled,
                            onCheckedChange = { if (it) vm.toggleEmail2fa(true) else vm.disable2fa() },
                            enabled = !state.working,
                            colors = SwitchDefaults.colors(checkedTrackColor = AppColors.primary),
                        )
                    }
                }
            }
        }

        // ── TOTP authenticator ──────────────────────────────────────────────────
        item {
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
        }

        // ── Recovery codes (after TOTP setup/confirm) ────────────────────────────
        if (state.recoveryCodes.isNotEmpty()) {
            item {
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("Rezervni kodovi", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                        Text("Sačuvaj ih na sigurno — svaki radi jednom ako izgubiš pristup.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        state.recoveryCodes.forEach { SelectableMono(it) }
                    }
                }
            }
        }

        // ── Danger zone: deactivate ──────────────────────────────────────────────
        item { SectionHeader("Opasna zona", Icons.Outlined.DeleteForever) }
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (state.showDeactivate) {
                        Text("Deaktivacija naloga", style = MaterialTheme.typography.titleMedium, color = AppColors.coral, fontWeight = FontWeight.Bold)
                        Text("Potvrdi lozinkom. Nakon deaktivacije bićeš odjavljen.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        GlassTextField(state.deactivatePassword, vm::setDeactivatePassword, "Lozinka", isPassword = true)
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            GlassGhostButton("Odustani", onClick = vm::closeDeactivate, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                            GlassButton("Deaktiviraj", onClick = vm::confirmDeactivate, loading = state.working, loadingText = "Slanje…", icon = Icons.Outlined.DeleteForever, modifier = Modifier.weight(1f))
                        }
                    } else {
                        Text("Deaktiviraj nalog", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                        Text("Tvoji podaci se zadržavaju, ali se ne možeš prijaviti dok ga fakultet ponovo ne aktivira.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        GlassGhostButton("Deaktiviraj nalog", onClick = vm::openDeactivate, icon = Icons.Outlined.DeleteForever)
                    }
                }
            }
        }
    }
}

private fun methodLabel(method: String): String = when (method) {
    "totp" -> "authenticator"
    "email" -> "email"
    else -> method
}

/** Monospace, visually distinct box for secrets/codes. */
@Composable
private fun SelectableMono(text: String) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        Text(
            text,
            style = MaterialTheme.typography.bodyLarge.copy(fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace),
            color = AppColors.textPrimary,
        )
    }
}
