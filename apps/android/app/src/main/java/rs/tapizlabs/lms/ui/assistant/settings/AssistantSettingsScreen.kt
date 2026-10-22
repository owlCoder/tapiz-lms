package rs.tapizlabs.lms.ui.assistant.settings

import androidx.compose.runtime.Composable
import rs.tapizlabs.lms.ui.settings.AppLockSettingsViewModel
import rs.tapizlabs.lms.ui.settings.SettingsScreen

/** Both roles use the same searchable settings; the license row is assistant-only. */
@Composable
fun AssistantSettingsScreen(
    onOpenAbout: () -> Unit,
    onScanLogin: () -> Unit,
    onOpenLicense: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenNotificationPreferences: () -> Unit,
    onOpenAccountAccess: () -> Unit,
    appLockVm: AppLockSettingsViewModel,
    onOverlayVisibilityChanged: (Boolean) -> Unit = {},
) {
    SettingsScreen(onOverlayVisibilityChanged = onOverlayVisibilityChanged, onOpenAccountAccess = onOpenAccountAccess, onOpenAbout = onOpenAbout, onScanLogin = onScanLogin, onOpenProfile = onOpenProfile, assistant = true, onOpenNotificationPreferences = onOpenNotificationPreferences, onOpenLicense = onOpenLicense, appLockVm = appLockVm)
}
