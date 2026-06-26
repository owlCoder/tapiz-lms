package rs.tapizlms.app.ui.assistant.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SettingsNavRow
import rs.tapizlms.app.ui.components.ThemePickerCard
import rs.tapizlms.app.ui.components.stickyPageHeaderContentTopPadding
import rs.tapizlms.app.ui.gating.LocalEntitlements
import rs.tapizlms.app.ui.theme.ThemeViewModel

/**
 * Assistant settings: appearance, the license card (assistant-only) and "more"
 * (about). Account actions (password / 2FA / deactivate) live in the Profile sheet
 * (dashboard avatar); Forms moved to the subject detail. Order: Izgled, Licenca,
 * Više.
 */
@Composable
fun AssistantSettingsScreen(
    onOpenAbout: () -> Unit,
    onScanLogin: () -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val headerContentTopPadding = stickyPageHeaderContentTopPadding()
    val entitlements = LocalEntitlements.current
    // License detail lives in a bottom-sheet (less clutter on the settings page).
    var licenseDetailOpen by remember { mutableStateOf(false) }

    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = headerContentTopPadding, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Appearance — shared theme picker (icon + label), identical to the student.
        item { SectionHeader("Izgled", Icons.Outlined.Palette) }
        item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }

        // Account — QR login to tapiz.site, mirroring the student settings.
        item { SectionHeader("Nalog", Icons.Outlined.AccountCircle) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.QrCodeScanner,
                title = "Skeniraj QR kod za prijavu",
                subtitle = "Prijavi se na tapiz.site skeniranjem koda",
                onClick = onScanLogin,
            )
        }

        // License (assistant-only) — summary row; full details open in a sheet.
        item { SectionHeader("Licenca", Icons.Outlined.WorkspacePremium) }
        item { LicenseSummaryCard(entitlements, onClick = { licenseDetailOpen = true }) }

        // More.
        item { SectionHeader("Više", Icons.Outlined.Info) }
        item { SettingsNavRow(Icons.Outlined.Info, "O aplikaciji", "Verzija i informacije", onOpenAbout) }
    }

    LicenseDetailOverlay(
        entitlements = entitlements,
        visible = licenseDetailOpen,
        onDismiss = { licenseDetailOpen = false },
    )
    }
}
