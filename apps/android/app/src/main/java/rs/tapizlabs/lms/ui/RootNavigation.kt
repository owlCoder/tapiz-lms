package rs.tapizlabs.lms.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import rs.tapizlabs.lms.ui.auth.LoginScreen
import rs.tapizlabs.lms.ui.auth.RegisterScreen
import rs.tapizlabs.lms.ui.components.GradientBackground
import rs.tapizlabs.lms.ui.components.SessionLoadingScreen
import rs.tapizlabs.lms.ui.navigation.MainScaffold
import rs.tapizlabs.lms.ui.navigation.Routes
import rs.tapizlabs.lms.ui.onboarding.OnboardingScreen
import rs.tapizlabs.lms.ui.onboarding.OnboardingViewModel

/**
 * Top-level router. Swaps between the auth graph and the main app graph based on
 * whether a JWT is stored. Everything sits on the shared [GradientBackground].
 */
@Composable
fun RootNavigation(
    appNavController: NavHostController,
    vm: RootViewModel = hiltViewModel(),
    onboardingVm: OnboardingViewModel = hiltViewModel(),
    appLockVm: AppLockViewModel = hiltViewModel(),
) {
    val onboardingDone by onboardingVm.onboardingDone.collectAsStateWithLifecycle()

    if (!onboardingDone) {
        OnboardingScreen(vm = onboardingVm, onFinished = {})
        return
    }

    val session by vm.session.collectAsStateWithLifecycle()
    val appLockState by appLockVm.state.collectAsStateWithLifecycle()

    when (val s = session) {
        // Owns its own animated background (busier drift than the static
        // GradientBackground every other screen uses), so it sits outside that
        // shared wrapper rather than nested inside it.
        SessionState.Loading -> SessionLoadingScreen()
        SessionState.LoggedOut -> GradientBackground { AuthGraph() }
        is SessionState.LoggedIn -> {
            // App-lock gate: shown instead of MainScaffold when the user has opted
            // in (enabled + a PIN or biometric configured) and hasn't unlocked yet
            // this process lifetime. isUnlockedThisSession is in-memory only, so it
            // naturally resets on process death — the gate is re-shown on every
            // cold start, but not on every recomposition/navigation within a run.
            val locked = appLockState.lockEnabled &&
                (appLockState.hasPinSet || appLockState.biometricEnabled) &&
                !appLockState.isUnlockedThisSession
            if (locked) {
                AppLockScreen(vm = appLockVm)
            } else {
                GradientBackground {
                    // MainScaffold owns the whole authenticated area, including the QR
                    // scanner (now an overlay), so no extra nav graph is needed here.
                    MainScaffold(
                        displayName = s.displayName,
                        role = s.role,
                        onLoggedOut = { /* token flow flips us back to auth automatically */ },
                        navController = appNavController,
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthGraph() {
    val nav = rememberNavController()

    NavHost(navController = nav, startDestination = Routes.LOGIN) {
        composable(Routes.LOGIN) {
            LoginScreen(
                onLoggedIn = { /* session flow swaps the graph */ },
                onGoRegister = { nav.navigate(Routes.REGISTER) },
            )
        }
        composable(Routes.REGISTER) {
            RegisterScreen(
                onRegistered = { nav.popBackStack(Routes.LOGIN, inclusive = false) },
                onBackToLogin = { nav.popBackStack() },
            )
        }
    }
}
