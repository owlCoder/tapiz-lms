package rs.tapizlabs.lms.admin.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.ui.auth.AuthScreen
import rs.tapizlabs.lms.admin.ui.components.SessionLoadingScreen
import rs.tapizlabs.lms.admin.ui.onboarding.OnboardingScreen
import rs.tapizlabs.lms.admin.ui.onboarding.OnboardingViewModel

/**
 * Top-level router: brand loading screen (brief async resolve) → onboarding
 * (first launch only) → auth flow (login/2FA/TOTP setup) → main scaffold.
 * [RootViewModel.session] combines the onboarding-done and session-token
 * flows into one [SessionState], so there's a single `Loading` moment (shown
 * as [SessionLoadingScreen]) instead of resolving synchronously — matching
 * the Tapiz Boards/LMS/Pulse cold-start pattern.
 */
@Composable
fun RootNavigation(
    onboardingVm: OnboardingViewModel = hiltViewModel(),
    rootVm: RootViewModel = hiltViewModel(),
) {
    val session by rootVm.session.collectAsStateWithLifecycle()

    when (session) {
        is SessionState.Loading -> SessionLoadingScreen()
        is SessionState.Onboarding -> OnboardingScreen(vm = onboardingVm, onFinished = {})
        is SessionState.LoggedIn -> MainScaffold(onLoggedOut = {})
        is SessionState.LoggedOut -> AuthScreen(onLoggedIn = {})
    }
}
