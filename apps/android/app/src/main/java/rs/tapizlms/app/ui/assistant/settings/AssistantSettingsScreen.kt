package rs.tapizlms.app.ui.assistant.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.PageHeader
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SettingsNavRow
import rs.tapizlms.app.ui.components.ThemePickerCard
import rs.tapizlms.app.data.model.FeatureKeys
import rs.tapizlms.app.ui.gating.LocalEntitlements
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
    onShowHelp: (HelpInfo) -> Unit,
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
        item {
            PageHeader(
                "Postavke",
                "Licenca, izgled i bezbednost",
                trailing = {
                    HelpButton(onClick = {
                        onShowHelp(
                            HelpInfo(
                                "Postavke",
                                "Ovde vidiš svoju licencu, menjaš temu (svetla/tamna/sistemska), lozinku i " +
                                    "bezbednost naloga. Odjava je na ekranu „Nalog“ (avatar gore desno na početnoj).",
                            ),
                        )
                    })
                },
            )
        }

        // License (assistant-only).
        item { SectionHeader("Licenca", Icons.Outlined.WorkspacePremium) }
        item { LicenseCard(entitlements) }

        // Appearance — shared theme picker (icon + label), identical to the student.
        item { SectionHeader("Izgled", Icons.Outlined.Palette) }
        item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }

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
        item { SettingsNavRow(Icons.Outlined.Password, "Promena lozinke", "Ažuriraj lozinku naloga", onChangePassword) }
        item { SettingsNavRow(Icons.Outlined.Security, "2FA i nalog", "Dvofaktorska zaštita i deaktivacija", onOpenSecurity) }

        // About.
        item { SectionHeader("Više", Icons.Outlined.Info) }
        item { SettingsNavRow(Icons.Outlined.Info, "O aplikaciji", "Verzija i informacije", onOpenAbout) }
    }
}
