package rs.tapizlabs.lms.ui.assistant.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.GradientBackground
import rs.tapizlabs.lms.ui.components.LanguagePickerCard
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SettingsNavRow
import rs.tapizlabs.lms.ui.components.SkinPickerCard
import rs.tapizlabs.lms.ui.components.StatusStylePageHeader
import rs.tapizlabs.lms.ui.components.ThemePickerCard
import rs.tapizlabs.lms.ui.gating.LocalEntitlements
import rs.tapizlabs.lms.ui.i18n.LANGUAGE_SELECTION_ENABLED
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.ThemeViewModel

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
    onOpenLicense: () -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
    languageVm: LanguageViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val skin by themeVm.skin.collectAsStateWithLifecycle()
    val language by languageVm.language.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val entitlements = LocalEntitlements.current

    Box(Modifier.fillMaxSize()) {
    GradientBackground {
    LazyColumn(
        modifier = Modifier.fillMaxSize().statusBarsPadding(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { StatusStylePageHeader(strings.navSettingsTitle, strings.navSettingsSubtitleAssistant) }

        // Appearance — shared theme picker (icon + label), identical to the student.
        item { SectionHeader(strings.sectionAppearance, Icons.Outlined.Palette) }
        item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }
        item { SectionHeader(strings.sectionSkin, Icons.Outlined.Palette) }
        item { SkinPickerCard(selected = skin, onSelect = themeVm::setSkin) }

        // Language — wired end-to-end but hidden until the English dictionary is
        // complete (LANGUAGE_SELECTION_ENABLED).
        if (LANGUAGE_SELECTION_ENABLED) {
            item { SectionHeader(strings.sectionLanguage, Icons.Outlined.Language) }
            item { LanguagePickerCard(selected = language, onSelect = languageVm::setLanguage) }
        }

        // Account — QR login to tapiz.site, mirroring the student settings.
        item { SectionHeader(strings.sectionAccount, Icons.Outlined.AccountCircle) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.QrCodeScanner,
                title = strings.scanQrLoginTitle,
                subtitle = strings.scanQrLoginSubtitle,
                onClick = onScanLogin,
            )
        }

        // License (assistant-only) — summary row; full details open in a sheet
        // (rendered by the scaffold so it gets the shared blurred backdrop).
        item { SectionHeader(strings.sectionLicense, Icons.Outlined.WorkspacePremium) }
        item { LicenseSummaryCard(entitlements, onClick = onOpenLicense) }

        // More.
        item { SectionHeader(strings.sectionMore, Icons.Outlined.Info) }
        item { SettingsNavRow(Icons.Outlined.Info, strings.aboutAppTitle, strings.aboutAppSubtitle, onOpenAbout) }
    }
    }
    }
}
