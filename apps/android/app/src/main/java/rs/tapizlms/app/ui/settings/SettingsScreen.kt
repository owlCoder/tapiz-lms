package rs.tapizlms.app.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.StickyPageHeader
import rs.tapizlms.app.ui.components.SettingsNavRow
import rs.tapizlms.app.ui.components.ThemePickerCard
import rs.tapizlms.app.ui.theme.ThemeViewModel

@Composable
fun SettingsScreen(
    onOpenAbout: () -> Unit,
    onScanLogin: () -> Unit,
    onShowHelp: (HelpInfo) -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    // Own (screen-local) haze source so the sticky header can frost-blur the
    // list: on these tab routes the scaffold already tags the NavHost as a
    // source for the chrome state, and a header inside that subtree can't sample
    // itself — a dedicated local state keeps the header a sibling of its source.
    val hazeState = remember { HazeState() }

    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(hazeState),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 148.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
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

        // (Security — password / 2FA / deactivate — now lives in the Profile sheet.)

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
    StickyPageHeader(
        title = "Postavke",
        subtitle = "Prilagodi aplikaciju svom ritmu",
        modifier = Modifier.align(Alignment.TopCenter),
        hazeState = hazeState,
        trailing = {
            HelpButton(onClick = {
                onShowHelp(
                    HelpInfo(
                        "Postavke",
                        "Ovde menjaš temu (svetla/tamna/sistemska) i prijavu QR kodom. " +
                            "Lozinku i bezbednost naloga menjaš na profilu (avatar gore).",
                    ),
                )
            })
        },
    )
    }
}
