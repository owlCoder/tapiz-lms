package rs.tapizlabs.lms.admin.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.ui.auth.AuthScreen
import rs.tapizlabs.lms.admin.ui.onboarding.OnboardingScreen
import rs.tapizlabs.lms.admin.ui.onboarding.OnboardingViewModel

/**
 * Top-level router: onboarding (first launch only) → auth flow (login/2FA/
 * TOTP setup) → main scaffold. [RootViewModel.hasSession] and
 * [OnboardingViewModel.onboardingDone] are both seeded synchronously from
 * disk (`stateIn(..., started = SharingStarted.Eagerly, initialValue = ...)`),
 * so the very first composition already lands on the right screen — no flash
 * of onboarding/login for state that was already resolved.
 */
@Composable
fun RootNavigation(
    onboardingVm: OnboardingViewModel = hiltViewModel(),
    rootVm: RootViewModel = hiltViewModel(),
) {
    val onboardingDone by onboardingVm.onboardingDone.collectAsStateWithLifecycle()
    val hasSession by rootVm.hasSession.collectAsStateWithLifecycle()

    if (!onboardingDone) {
        OnboardingScreen(vm = onboardingVm, onFinished = {})
        return
    }

    if (hasSession) {
        MainScaffold(onLoggedOut = {})
    } else {
        AuthScreen(onLoggedIn = {})
    }
}
