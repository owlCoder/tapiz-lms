package rs.tapizlms.app.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import rs.tapizlms.app.ui.auth.LoginScreen
import rs.tapizlms.app.ui.auth.RegisterScreen
import rs.tapizlms.app.ui.components.GradientBackground
import rs.tapizlms.app.ui.components.LoadingState
import rs.tapizlms.app.ui.navigation.MainScaffold
import rs.tapizlms.app.ui.navigation.Routes

/**
 * Top-level router. Swaps between the auth graph and the main app graph based on
 * whether a JWT is stored. Everything sits on the shared [GradientBackground].
 */
@Composable
fun RootNavigation(
    appNavController: NavHostController,
    vm: RootViewModel = hiltViewModel(),
) {
    val session by vm.session.collectAsStateWithLifecycle()

    GradientBackground {
        when (val s = session) {
            SessionState.Loading -> LoadingState()
            SessionState.LoggedOut -> AuthGraph()
            is SessionState.LoggedIn -> {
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
