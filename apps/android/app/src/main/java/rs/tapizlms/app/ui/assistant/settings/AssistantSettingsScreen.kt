package rs.tapizlms.app.ui.assistant.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.local.ThemePref
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassDangerButton
import rs.tapizlms.app.ui.components.PageHeader
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.data.model.FeatureKeys
import rs.tapizlms.app.ui.gating.LocalEntitlements
import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.ThemeViewModel

/**
 * Assistant settings: theme, the license card (assistant-only), account actions
 * (change password / security / about), a Forms shortcut (gated 'forms'), and
 * logout. Reuses the shared theme + account screens; the gated Forms link locks
 * gracefully when the plan doesn't include it.
 */
@Composable
fun AssistantSettingsScreen(
    onChangePassword: () -> Unit,
    onOpenSecurity: () -> Unit,
    onOpenAbout: () -> Unit,
    onOpenForms: () -> Unit,
    onFormsLocked: () -> Unit,
    onLogout: () -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val entitlements = LocalEntitlements.current
    val formsUnlocked = entitlements.hasFeature(FeatureKeys.FORMS)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 56.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { PageHeader("Postavke", "Nalog, licenca i bezbednost") }

        // License (assistant-only).
        item { SectionHeader("Licenca", Icons.Outlined.WorkspacePremium) }
        item { LicenseCard(entitlements) }

        // Appearance.
        item { SectionHeader("Izgled", Icons.Outlined.AccountCircle) }
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ThemePref.entries.forEach { mode ->
                        ThemeOption(mode = mode, selected = theme == mode, modifier = Modifier.weight(1f)) { themeVm.setTheme(mode) }
                    }
                }
            }
        }

        // Tools.
        item { SectionHeader("Alati", Icons.AutoMirrored.Outlined.Assignment) }
        item {
            rs.tapizlms.app.ui.gating.LockableNavRow(
                icon = Icons.AutoMirrored.Outlined.Assignment,
                title = "Forme",
                subtitle = "Pregled formi, odgovora i statistike",
                unlocked = formsUnlocked,
                onClick = onOpenForms,
                onLocked = onFormsLocked,
            )
        }

        // Security.
        item { SectionHeader("Sigurnost", Icons.Outlined.Lock) }
        item { NavRow(Icons.Outlined.Password, "Promena lozinke", "Ažuriraj lozinku naloga", onChangePassword) }
        item { NavRow(Icons.Outlined.Security, "2FA i nalog", "Dvofaktorska zaštita i deaktivacija", onOpenSecurity) }

        // About + logout.
        item { SectionHeader("Više", Icons.Outlined.Info) }
        item { NavRow(Icons.Outlined.Info, "O aplikaciji", "Verzija i informacije", onOpenAbout) }
        item { GlassDangerButton(text = "Odjavi se", onClick = onLogout, icon = Icons.AutoMirrored.Outlined.Logout) }
    }
}

@Composable
private fun ThemeOption(mode: ThemePref, selected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) AppColors.accentSoft else AppColors.cardSubtle)
            .clickableNoRipple(onClick)
            .padding(vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            mode.label,
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) AppColors.primary else AppColors.textPrimary,
        )
    }
}

private val ThemePref.label: String
    get() = when (this) {
        ThemePref.System -> "Auto"
        ThemePref.Light -> "Svetla"
        ThemePref.Dark -> "Tamna"
    }

@Composable
private fun NavRow(icon: ImageVector, title: String, subtitle: String, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}
