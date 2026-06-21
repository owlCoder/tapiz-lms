package site.tapiz.student.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import site.tapiz.student.ui.attendance.ScanScreen
import site.tapiz.student.ui.auth.ForgotPasswordScreen
import site.tapiz.student.ui.auth.LoginScreen
import site.tapiz.student.ui.auth.RegisterScreen
import site.tapiz.student.ui.components.GradientBackground
import site.tapiz.student.ui.components.LoadingState
import site.tapiz.student.ui.navigation.MainScaffold
import site.tapiz.student.ui.navigation.Routes

/**
 * Top-level router. Swaps between the auth graph and the main app graph based on
 * whether a JWT is stored. Everything sits on the shared [GradientBackground].
 */
@Composable
fun RootNavigation(vm: RootViewModel = hiltViewModel()) {
    val session by vm.session.collectAsStateWithLifecycle()
    val navController = rememberNavController()

    GradientBackground {
        when (val s = session) {
            SessionState.Loading -> LoadingState()
            SessionState.LoggedOut -> AuthGraph()
            is SessionState.LoggedIn -> {
                NavHost(navController = navController, startDestination = "app") {
                    composable("app") {
                        MainScaffold(
                            displayName = s.displayName,
                            onLoggedOut = { /* token flow flips us back to auth automatically */ },
                            onScan = { navController.navigate(Routes.SCAN) },
                        )
                    }
                    composable(Routes.SCAN) {
                        ScanScreen(onDone = { navController.popBackStack() })
                    }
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
                onForgotPassword = { nav.navigate(Routes.FORGOT_PASSWORD) },
            )
        }
        composable(Routes.REGISTER) {
            RegisterScreen(
                onRegistered = { nav.popBackStack(Routes.LOGIN, inclusive = false) },
                onBackToLogin = { nav.popBackStack() },
            )
        }
        composable(Routes.FORGOT_PASSWORD) {
            ForgotPasswordScreen(onBack = { nav.popBackStack() })
        }
    }
}
