package rs.tapizlabs.lms.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.QrCodeScanner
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
import rs.tapizlabs.lms.ui.i18n.LANGUAGE_SELECTION_ENABLED
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.ThemeViewModel

@Composable
fun SettingsScreen(
    onOpenAbout: () -> Unit,
    onScanLogin: () -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
    languageVm: LanguageViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val skin by themeVm.skin.collectAsStateWithLifecycle()
    val language by languageVm.language.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    Box(Modifier.fillMaxSize()) {
    GradientBackground {
    LazyColumn(
        modifier = Modifier.fillMaxSize().statusBarsPadding(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 12.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { StatusStylePageHeader(strings.navSettingsTitle, strings.navSettingsSubtitle) }

        // Appearance / theme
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

        // Account — login via QR (scan the code shown on tapiz.site to log the
        // web session in with this account).
        item { SectionHeader(strings.sectionAccount, Icons.Outlined.AccountCircle) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.QrCodeScanner,
                title = strings.scanQrLoginTitle,
                subtitle = strings.scanQrLoginSubtitle,
                onClick = onScanLogin,
            )
        }

        // (Security — password / 2FA / deactivate — now lives in the Profile sheet.)

        // About
        item { SectionHeader(strings.sectionMore, Icons.Outlined.Info) }
        item {
            SettingsNavRow(
                icon = Icons.Outlined.Info,
                title = strings.aboutAppTitle,
                subtitle = strings.aboutAppSubtitle,
                onClick = onOpenAbout,
            )
        }
    }
    }
    }
}
