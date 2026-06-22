package rs.tapizlms.app.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Security
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.PageHeader
import rs.tapizlms.app.ui.components.SettingsNavRow
import rs.tapizlms.app.ui.components.ThemePickerCard
import rs.tapizlms.app.ui.theme.ThemeViewModel

@Composable
fun SettingsScreen(
    onOpenAbout: () -> Unit,
    onChangePassword: () -> Unit,
    onOpenSecurity: () -> Unit,
    onScanLogin: () -> Unit,
    onShowHelp: (HelpInfo) -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 56.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            PageHeader(
                "Postavke",
                "Prilagodi aplikaciju svom ritmu",
                trailing = {
                    HelpButton(onClick = {
                        onShowHelp(
                            HelpInfo(
                                "Postavke",
                                "Ovde menjaš temu (svetla/tamna/sistemska), lozinku i bezbednost naloga. " +
                                    "Promene se primenjuju odmah.",
                            ),
                        )
                    })
                },
            )
        }

        // Appearance / theme
        item { SectionHeader("Izgled", Icons.Outlined.Palette) }
        item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }

        // Account — login via QR (scan the code shown on tapiz.site to log the
        // web session in with this account).
        item { SectionHeader("Nalog", Icons.Outlined.AccountCircle) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.QrCodeScanner,
                title = "Skeniraj QR kod za prijavu",
                subtitle = "Prijavi se na tapiz.site skeniranjem koda",
                onClick = onScanLogin,
            )
        }

        // Security
        item { SectionHeader("Sigurnost", Icons.Outlined.Lock) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.Password,
                title = "Promena lozinke",
                subtitle = "Ažuriraj lozinku svog naloga",
                onClick = onChangePassword,
            )
        }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.Security,
                title = "2FA i nalog",
                subtitle = "Dvofaktorska zaštita i deaktivacija",
                onClick = onOpenSecurity,
            )
        }

        // About
        item { SectionHeader("Više", Icons.Outlined.Info) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.Info,
                title = "O aplikaciji",
                subtitle = "Verzija, informacije i šta je novo",
                onClick = onOpenAbout,
            )
        }
    }
}
