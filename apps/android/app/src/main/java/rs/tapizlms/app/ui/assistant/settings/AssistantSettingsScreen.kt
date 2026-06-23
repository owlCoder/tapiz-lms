package rs.tapizlms.app.ui.assistant.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.ui.components.StickyPageHeader
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SettingsNavRow
import rs.tapizlms.app.ui.components.ThemePickerCard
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
    onShowHelp: (HelpInfo) -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val entitlements = LocalEntitlements.current

    Box(Modifier.fillMaxSize()) {
    // Own (screen-local) haze source so the sticky header can frost-blur the
    // list: on these tab routes the scaffold already tags the NavHost as a
    // source for the chrome state, and a header inside that subtree can't sample
    // itself — a dedicated local state keeps the header a sibling of its source.
    val hazeState = remember { HazeState() }
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(hazeState),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 148.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Appearance — shared theme picker (icon + label), identical to the student.
        item { SectionHeader("Izgled", Icons.Outlined.Palette) }
        item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }

        // License (assistant-only).
        item { SectionHeader("Licenca", Icons.Outlined.WorkspacePremium) }
        item { LicenseCard(entitlements) }

        // More.
        item { SectionHeader("Više", Icons.Outlined.Info) }
        item { SettingsNavRow(Icons.Outlined.Info, "O aplikaciji", "Verzija i informacije", onOpenAbout) }
    }
    StickyPageHeader(
            hazeState = hazeState,
        title = "Postavke",
        subtitle = "Izgled i licenca",
        modifier = Modifier.align(Alignment.TopCenter),
        trailing = {
            HelpButton(onClick = {
                onShowHelp(
                    HelpInfo(
                        "Postavke",
                        "Menjaš temu (svetla/tamna/sistemska) i vidiš svoju licencu. Lozinku, 2FA i " +
                            "odjavu otvaraš na profilu (avatar gore desno na početnoj).",
                    ),
                )
            })
        },
    )
    }
}
