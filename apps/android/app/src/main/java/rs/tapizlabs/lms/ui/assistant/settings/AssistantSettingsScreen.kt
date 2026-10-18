package rs.tapizlabs.lms.ui.assistant.settings

import androidx.biometric.BiometricManager
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Pin
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GradientBackground
import rs.tapizlabs.lms.ui.components.LanguagePickerCard
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SettingsNavRow
import rs.tapizlabs.lms.ui.components.StatusStylePageHeader
import rs.tapizlabs.lms.ui.components.ThemePickerCard
import rs.tapizlabs.lms.ui.components.tapizSwitchColors
import rs.tapizlabs.lms.ui.gating.LocalEntitlements
import rs.tapizlabs.lms.ui.i18n.LANGUAGE_SELECTION_ENABLED
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.settings.AppLockSettingsViewModel
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.ThemeViewModel

/**
 * Assistant settings: appearance, the license card (assistant-only) and "more" (about). Account
 * actions (password / 2FA / deactivate) live in the Profile sheet (dashboard avatar); Forms moved
 * to the subject detail. Order: Izgled, Licenca, Više.
 */
@Composable
fun AssistantSettingsScreen(
    onOpenAbout: () -> Unit,
    onScanLogin: () -> Unit,
    onOpenLicense: () -> Unit,
    appLockVm: AppLockSettingsViewModel,
    themeVm: ThemeViewModel = hiltViewModel(),
    languageVm: LanguageViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val language by languageVm.language.collectAsStateWithLifecycle()
    val appLockState by appLockVm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    var settingsQuery by rememberSaveable { mutableStateOf("") }
    fun matches(vararg labels: String) =
        settingsQuery.isBlank() ||
            labels.any { it.contains(settingsQuery.trim(), ignoreCase = true) }

    val entitlements = LocalEntitlements.current
    val toast = LocalToast.current
    val context = LocalContext.current
    val biometricHardwareAvailable =
        remember(context) {
            BiometricManager.from(context)
                .canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) ==
                BiometricManager.BIOMETRIC_SUCCESS
        }

    LaunchedEffect(appLockState.message) {
        appLockState.message?.let {
            toast.success(it)
            appLockVm.consumeMessage()
        }
    }

    GradientBackground {
        LazyColumn(
            modifier = Modifier.fillMaxSize().statusBarsPadding(),
            contentPadding =
                PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                StatusStylePageHeader(
                    strings.navSettingsTitle,
                    strings.navSettingsSubtitleAssistant,
                    icon = Icons.Outlined.Settings,
                )
            }

            item {
                rs.tapizlabs.lms.ui.components.InlineSearchField(
                    settingsQuery,
                    { settingsQuery = it },
                    strings.settingsSearchPlaceholder,
                )
            }
            if (matches(strings.sectionAppearance, strings.sectionLanguage)) {
                // Appearance — shared theme picker (icon + label), identical to the student.
                item { SectionHeader(strings.sectionAppearance, Icons.Outlined.Palette) }
                item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }

                // Language — wired end-to-end but hidden until the English dictionary is
                // complete (LANGUAGE_SELECTION_ENABLED).
                if (LANGUAGE_SELECTION_ENABLED) {
                    item { SectionHeader(strings.sectionLanguage, Icons.Outlined.Language) }
                    item {
                        LanguagePickerCard(selected = language, onSelect = languageVm::setLanguage)
                    }
                }
            }
            if (
                matches(
                    strings.sectionAccount,
                    strings.scanQrLoginTitle,
                    strings.scanQrLoginSubtitle,
                )
            ) {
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
            }
            if (matches(strings.sectionLicense)) {
                // License (assistant-only) — summary row; full details open in a sheet
                // (rendered by the scaffold so it gets the shared blurred backdrop).
                item { SectionHeader(strings.sectionLicense, Icons.Outlined.WorkspacePremium) }
                item { LicenseSummaryCard(entitlements, onClick = onOpenLicense) }
            }
            if (
                matches(
                    strings.appLockSectionTitle,
                    strings.appLockSectionSubtitle,
                    strings.appLockBiometricSwitchLabel,
                )
            ) {
                // App lock — device-level PIN/biometric gate, independent of login. Shared
                // config store/ViewModel with the student settings (`AppLockSettingsViewModel`).
                item { SectionHeader(strings.appLockSectionTitle, Icons.Outlined.Lock) }
                item {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text(
                                        strings.appLockEnabledSwitchLabel,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = AppColors.textPrimary,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    Text(
                                        strings.appLockSectionSubtitle,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = AppColors.textMuted,
                                    )
                                }
                                Switch(
                                    checked = appLockState.enabled,
                                    onCheckedChange = appLockVm::setEnabled,
                                    colors = tapizSwitchColors(),
                                )
                            }

                            if (
                                appLockState.enabled &&
                                    appLockState.hasPinSet &&
                                    biometricHardwareAvailable
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text(
                                            strings.appLockBiometricSwitchLabel,
                                            style = MaterialTheme.typography.titleMedium,
                                            color = AppColors.textPrimary,
                                            fontWeight = FontWeight.SemiBold,
                                        )
                                        Text(
                                            strings.appLockBiometricSwitchDescription,
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = AppColors.textMuted,
                                        )
                                    }
                                    Switch(
                                        checked = appLockState.biometricEnabled,
                                        onCheckedChange = appLockVm::setBiometricEnabled,
                                        colors = tapizSwitchColors(),
                                    )
                                }
                            }
                        }
                    }
                }
                if (appLockState.enabled) {
                    item {
                        SettingsNavRow(
                            icon = Icons.Outlined.Pin,
                            title =
                                if (appLockState.hasPinSet) strings.appLockChangePinTitle
                                else strings.appLockSetPinTitle,
                            subtitle =
                                if (appLockState.hasPinSet) strings.appLockChangePinSubtitle
                                else strings.appLockSetPinSubtitle,
                            onClick = appLockVm::openPinSheet,
                        )
                    }
                }
            }
            if (matches(strings.sectionMore, strings.aboutAppTitle, strings.aboutAppSubtitle)) {
                // More.
                item { SectionHeader(strings.sectionMore, Icons.Outlined.Info) }
                item {
                    SettingsNavRow(
                        Icons.Outlined.Info,
                        strings.aboutAppTitle,
                        strings.aboutAppSubtitle,
                        onOpenAbout,
                    )
                }
            }
        }
    }
}
