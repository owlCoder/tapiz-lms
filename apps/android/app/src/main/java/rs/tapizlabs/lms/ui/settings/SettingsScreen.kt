package rs.tapizlabs.lms.ui.settings

import androidx.biometric.BiometricManager
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.automirrored.outlined.ManageSearch
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LANGUAGE_SELECTION_ENABLED
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.personalization.ExperienceToggle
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
    onOverlayVisibilityChanged: (Boolean) -> Unit = {},
    experienceVm: rs.tapizlabs.lms.ui.personalization.ExperienceViewModel = hiltViewModel(),
    appLockVm: AppLockSettingsViewModel,
    themeVm: ThemeViewModel = hiltViewModel(),
    languageVm: LanguageViewModel = hiltViewModel(),
) {
    val experience by experienceVm.state.collectAsStateWithLifecycle()
    val theme by themeVm.theme.collectAsStateWithLifecycle()
    val language by languageVm.language.collectAsStateWithLifecycle()
    val appLockState by appLockVm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val copy = s.settingsLayout
    var query by rememberSaveable { mutableStateOf("") }
    var panel by rememberSaveable { mutableStateOf<String?>(null) }
    val reportVisibility by rememberUpdatedState(onOverlayVisibilityChanged)
    DisposableEffect(panel != null) {
        reportVisibility(panel != null)
        onDispose { reportVisibility(false) }
    }
    val focus = LocalFocusManager.current
    fun showPanel(value: String) { focus.clearFocus(); panel = value }
    fun matches(vararg labels: String) = rs.tapizlabs.lms.core.matchesSearch(query, *labels)
    val appearance = matches(s.settingsThemeKeyword, s.sectionAppearance, s.sectionLanguage, s.themeAuto, s.themeLight, s.themeDark,
        copy.display, copy.displayHint, s.displayDensity, s.displayCompact, s.displayContrast, s.displayContrastHint)
    val profile = matches(s.sectionAccount, s.settingsProfile, s.settingsProfileHint)
    val devices = onOpenAccountAccess != null && matches(s.sectionAccount, s.accountAccess.title, s.accountAccess.hint)
    val notifications = onOpenNotificationPreferences != null && matches(s.sectionAccount, s.notificationPreferences.title, s.notificationPreferences.hint)
    val qr = matches(s.sectionAccount, s.scanQrLoginTitle, s.scanQrLoginSubtitle)
    val account = profile || devices || notifications || qr
    val lock = matches(s.appLockSectionTitle, s.appLockSectionSubtitle, s.appLockBiometricSwitchLabel, "PIN")
    val home = matches(s.settingsHomeKeyword, s.dashboardCustomize, s.dashboardCustomizeHint, s.toolsPinned, s.dashboardInsights, s.dashboardActivity)
    val license = assistant && onOpenLicense != null && matches(s.sectionLicense)
    val about = matches(s.sectionMore, s.aboutAppTitle, s.aboutAppSubtitle)
    val toast = LocalToast.current
    val context = LocalContext.current
    val biometricAvailable = remember(context) {
        BiometricManager.from(context).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS
    }
    LaunchedEffect(appLockState.message) { appLockState.message?.let { toast.success(it); appLockVm.consumeMessage() } }

    GradientBackground {
        Box(Modifier.fillMaxSize()) {
            LazyColumn(
                Modifier.fillMaxSize().statusBarsPadding().imePadding().testTag("settings-list"),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 140.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp),
            ) {
                item("header") { StatusStylePageHeader(s.navSettingsTitle, copy.intro, icon = Icons.Outlined.Settings) }
                item("search") { InlineSearchField(query, { query = it }, s.settingsSearchPlaceholder, modifier = Modifier.testTag("settings-search")) }
                if (!appearance && !account && !lock && !home && !license && !about) item("empty") {
                    EmptyState(s.settingsNoResults, s.settingsNoResultsHint, Icons.AutoMirrored.Outlined.ManageSearch)
                }
                if (appearance) item("appearance") {
                    SettingsGroup(s.sectionAppearance, Icons.Outlined.Palette, Modifier.testTag("settings-appearance"), subtitle = copy.appearanceHint) {
                        ThemePickerCard(theme, themeVm::setTheme)
                        if (LANGUAGE_SELECTION_ENABLED) {
                            SettingsDivider()
                            Text(s.sectionLanguage, style = MaterialTheme.typography.titleSmall, color = AppColors.textSecondary)
                            LanguagePickerCard(language, languageVm::setLanguage)
                        }
                        SettingsDivider()
                        val summary = listOf(if (experience.compact) copy.compact else copy.comfortable,
                            if (experience.highContrast) copy.highContrast else copy.standardContrast).joinToString(" · ")
                        SettingsNavRow(Icons.Outlined.Tune, copy.display, summary, { showPanel("display") },
                            Modifier.testTag("settings-display"), inGroup = true)
                    }
                }
                if (account) item("account") {
                    SettingsGroup(s.sectionAccount, Icons.Outlined.ManageAccounts, Modifier.testTag("settings-account"), subtitle = copy.accountHint) {
                        if (profile) SettingsNavRow(Icons.Outlined.PersonOutline, s.settingsProfile, s.settingsProfileHint, onOpenProfile,
                            Modifier.testTag("settings-profile"), inGroup = true)
                        if (devices) {
                            if (profile) SettingsDivider()
                            SettingsNavRow(Icons.Outlined.Devices, s.accountAccess.title, s.accountAccess.hint, requireNotNull(onOpenAccountAccess),
                                Modifier.testTag("settings-account-access"), inGroup = true)
                        }
                        if (notifications) {
                            if (profile || devices) SettingsDivider()
                            SettingsNavRow(Icons.Outlined.NotificationsNone, s.notificationPreferences.title, s.notificationPreferences.hint,
                                requireNotNull(onOpenNotificationPreferences), Modifier.testTag("settings-notifications"), inGroup = true)
                        }
                        if (qr) {
                            if (profile || devices || notifications) SettingsDivider()
                            SettingsNavRow(Icons.Outlined.QrCodeScanner, s.scanQrLoginTitle, s.scanQrLoginSubtitle, onScanLogin,
                                Modifier.testTag("settings-web-login"), inGroup = true)
                        }
                    }
                }
                if (home) item("home") {
                    SettingsGroup(s.navHomeTab, Icons.Outlined.Home, modifier = Modifier.testTag("settings-home-group")) {
                        SettingsNavRow(Icons.Outlined.DashboardCustomize, s.dashboardCustomize, copy.homeHint, { showPanel("home") },
                            Modifier.testTag("settings-home"), inGroup = true)
                    }
                }
                if (lock) item("security") {
                    SettingsGroup(s.appLockSectionTitle, Icons.Outlined.Lock, Modifier.testTag("settings-security"), subtitle = copy.securityHint) {
                        ExperienceToggle(s.appLockEnabledSwitchLabel, s.appLockSectionSubtitle, appLockState.enabled, appLockVm::setEnabled)
                        if (appLockState.enabled && appLockState.hasPinSet && biometricAvailable) {
                            SettingsDivider()
                            ExperienceToggle(s.appLockBiometricSwitchLabel, s.appLockBiometricSwitchDescription, appLockState.biometricEnabled, appLockVm::setBiometricEnabled)
                        }
                        if (appLockState.enabled) {
                            SettingsDivider()
                            SettingsNavRow(Icons.Outlined.Pin,
                                if (appLockState.hasPinSet) s.appLockChangePinTitle else s.appLockSetPinTitle,
                                if (appLockState.hasPinSet) s.appLockChangePinSubtitle else s.appLockSetPinSubtitle,
                                appLockVm::openPinSheet, inGroup = true)
                        }
                    }
                }
                if (license) item("license") {
                    Column(Modifier.testTag("settings-license"), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        SectionHeader(s.sectionLicense, Icons.Outlined.Verified)
                        rs.tapizlabs.lms.ui.assistant.settings.LicenseSummaryCard(rs.tapizlabs.lms.ui.gating.LocalEntitlements.current, requireNotNull(onOpenLicense))
                    }
                }
                if (about) item("about") {
                    SettingsGroup(s.sectionMore, Icons.Outlined.MoreHoriz) {
                        SettingsNavRow(Icons.Outlined.Info, s.aboutAppTitle, s.aboutAppSubtitle, onOpenAbout, Modifier.testTag("settings-about"), inGroup = true)
                    }
                }
                item("version") { Text("Tapiz LMS · ${rs.tapizlabs.lms.BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted) }
            }
            SheetOverlay(panel != null, if (panel == "display") copy.display else s.dashboardCustomize,
                onDismiss = { panel = null }, heightFraction = null, icon = if (panel == "display") Icons.Outlined.Tune else Icons.Outlined.DashboardCustomize) {
                Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(20.dp).testTag("settings-detail-panel"), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    if (panel == "display") {
                        Text(copy.displayHint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        ContentCard {
                            ExperienceToggle(s.displayCompact, s.displayDensityHint, experience.compact, experienceVm::setCompact)
                            SettingsDivider()
                            ExperienceToggle(s.displayContrast, s.displayContrastHint, experience.highContrast, experienceVm::setHighContrast)
                        }
                    } else if (panel == "home") {
                        rs.tapizlabs.lms.ui.personalization.CustomizeHomeCard(assistant, experienceVm)
                    }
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
