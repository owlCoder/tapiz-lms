package rs.tapizlabs.lms.ui.settings

import androidx.biometric.BiometricManager
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Devices
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Pin
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Settings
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.testTag
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.GradientBackground
import rs.tapizlabs.lms.ui.components.LanguagePickerCard
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SettingsNavRow
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.StatusStylePageHeader
import rs.tapizlabs.lms.ui.components.ThemePickerCard
import rs.tapizlabs.lms.ui.components.tapizSwitchColors
import rs.tapizlabs.lms.ui.i18n.LANGUAGE_SELECTION_ENABLED
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.ThemeViewModel

@Composable
fun SettingsScreen(
    onOpenAbout: () -> Unit,
    onScanLogin: () -> Unit,
    onOpenProfile: () -> Unit,
    assistant: Boolean = false,
    onOpenNotificationPreferences: (() -> Unit)? = null,
    onOpenLicense: (() -> Unit)? = null,
    onOpenAccountAccess: (() -> Unit)? = null,
    experienceVm: rs.tapizlabs.lms.ui.personalization.ExperienceViewModel = hiltViewModel(),
    appLockVm: AppLockSettingsViewModel,
    themeVm: ThemeViewModel = hiltViewModel(),
    languageVm: LanguageViewModel = hiltViewModel(),
) {
    val experience by experienceVm.state.collectAsStateWithLifecycle()
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val language by languageVm.language.collectAsStateWithLifecycle()
    val appLockState by appLockVm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    var settingsQuery by rememberSaveable { mutableStateOf("") }
    fun matches(vararg labels: String) =
        rs.tapizlabs.lms.core.matchesSearch(settingsQuery, *labels)

    val appearance = matches(strings.settingsThemeKeyword, strings.sectionAppearance, strings.sectionLanguage, strings.themeAuto, strings.themeLight, strings.themeDark, strings.displayDensity, strings.displayCompact, strings.displayContrast)
    val account = matches(strings.sectionAccount, strings.scanQrLoginTitle, strings.scanQrLoginSubtitle, strings.settingsProfile, strings.settingsProfileHint, strings.notificationPreferences.title, strings.notificationPreferences.hint, strings.accountAccess.title, strings.accountAccess.hint)
    val lock = matches(strings.appLockSectionTitle, strings.appLockSectionSubtitle, strings.appLockBiometricSwitchLabel, "PIN")
    val home = matches(strings.settingsHomeKeyword, strings.dashboardCustomize, strings.dashboardCustomizeHint, strings.toolsPinned)
    val license = assistant && matches(strings.sectionLicense)
    val about = matches(strings.sectionMore, strings.aboutAppTitle, strings.aboutAppSubtitle)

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
            modifier = Modifier.fillMaxSize().statusBarsPadding().imePadding().testTag("settings-list"),
            contentPadding =
                PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                StatusStylePageHeader(
                    strings.navSettingsTitle,
                    if (assistant) strings.navSettingsSubtitleAssistant else strings.navSettingsSubtitle,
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
            if (!appearance && !account && !lock && !home && !license && !about) {
                item { rs.tapizlabs.lms.ui.components.EmptyState(strings.settingsNoResults, strings.settingsNoResultsHint, Icons.Outlined.Settings) }
            }
            if (appearance) {
                // Appearance / theme
                item { SectionHeader(strings.sectionAppearance, Icons.Outlined.Palette) }
                item { ThemePickerCard(selected = theme, onSelect = themeVm::setTheme) }
                item {
                    GlassCard {
                        Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                            rs.tapizlabs.lms.ui.personalization.ExperienceToggle(strings.displayCompact, strings.displayDensityHint, experience.compact, experienceVm::setCompact)
                            rs.tapizlabs.lms.ui.personalization.ExperienceToggle(strings.displayContrast, strings.displayContrastHint, experience.highContrast, experienceVm::setHighContrast)
                        }
                    }
                }

                // Language — wired end-to-end but hidden until the English dictionary is
                // complete (LANGUAGE_SELECTION_ENABLED).
                if (LANGUAGE_SELECTION_ENABLED) {
                    item { SectionHeader(strings.sectionLanguage, Icons.Outlined.Language) }
                    item {
                        LanguagePickerCard(selected = language, onSelect = languageVm::setLanguage)
                    }
                }
            }
            if (account) {
                // Account — login via QR (scan the code shown on tapizlms.vercel.app to log the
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

                item {
                    SettingsNavRow(Icons.Outlined.AccountCircle, strings.settingsProfile, strings.settingsProfileHint, onOpenProfile)
                }
                if (onOpenAccountAccess != null) item {
                    SettingsNavRow(Icons.Outlined.Devices, strings.accountAccess.title, strings.accountAccess.hint,
                        onOpenAccountAccess, modifier = Modifier.testTag("settings-account-access"))
                }
                if (onOpenNotificationPreferences != null) item {
                    SettingsNavRow(Icons.Outlined.Notifications, strings.notificationPreferences.title, strings.notificationPreferences.hint, onOpenNotificationPreferences)
                }

            }
            if (home) {
                item { SectionHeader(strings.dashboardCustomize, androidx.compose.material.icons.Icons.Outlined.Home) }
                item { rs.tapizlabs.lms.ui.personalization.CustomizeHomeCard(assistant, experienceVm) }
            }
            if (license && onOpenLicense != null) {
                item { SectionHeader(strings.sectionLicense, androidx.compose.material.icons.Icons.Outlined.WorkspacePremium) }
                item { rs.tapizlabs.lms.ui.assistant.settings.LicenseSummaryCard(rs.tapizlabs.lms.ui.gating.LocalEntitlements.current, onOpenLicense) }
            }
            if (lock) {
                // App lock — device-level PIN/biometric gate, independent of login.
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
            if (about) {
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

/**
 * Shared PIN setup/change sheet — reused by both `SettingsScreen` and `AssistantSettingsScreen`.
 */
@Composable
fun PinSetupSheet(
    visible: Boolean,
    state: AppLockSettingsUiState,
    onDismiss: () -> Unit,
    onNewPinChange: (String) -> Unit,
    onConfirmPinChange: (String) -> Unit,
    onSave: () -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title =
            if (state.hasPinSet) strings.appLockPinSheetChangeTitle
            else strings.appLockPinSheetSetTitle,
        onDismiss = onDismiss,
        heightFraction = null,
        icon = Icons.Outlined.Pin,
    ) {
        Column(
            modifier =
                Modifier.weight(1f, fill = false).fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .imePadding()
                    .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { ErrorBanner(it) }
            GlassTextField(
                value = state.newPin,
                onValueChange = onNewPinChange,
                label = strings.appLockNewPinLabel,
                keyboardType = KeyboardType.NumberPassword,
            )
            GlassTextField(
                value = state.confirmPin,
                onValueChange = onConfirmPinChange,
                label = strings.appLockConfirmPinLabel,
                keyboardType = KeyboardType.NumberPassword,
            )
            GlassButton(
                strings.appLockSavePinAction,
                onClick = onSave,
                loading = state.working,
                icon = Icons.Outlined.Lock,
            )
        }
    }
}
