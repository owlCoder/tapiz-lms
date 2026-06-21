package rs.tapizlms.app.ui.navigation

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.navArgument
import rs.tapizlms.app.core.rememberIsOnline
import rs.tapizlms.app.ui.assistant.AssistantPlaceholder
import rs.tapizlms.app.ui.assistant.attendance.AssistantAttendancePickerScreen
import rs.tapizlms.app.ui.assistant.attendance.AssistantSubjectAttendanceScreen
import rs.tapizlms.app.ui.assistant.dashboard.AssistantDashboardScreen
import rs.tapizlms.app.ui.assistant.subjects.AssistantSubjectDetailScreen
import rs.tapizlms.app.ui.assistant.subjects.AssistantSubjectsScreen
import rs.tapizlms.app.ui.components.OfflineBanner
import rs.tapizlms.app.ui.theme.Motion

/**
 * The assistant authenticated area: its own tab set + nav graph, mirroring the
 * student scaffold's shape (floating bar, single back-stack root, offline strip)
 * but with assistant destinations. Real screens land per phase (currently
 * placeholders); keeping a separate scaffold means assistant navigation evolves
 * without touching the student flow.
 */
@Composable
internal fun AssistantScaffold(
    displayName: String,
    onLoggedOut: () -> Unit,
    navController: NavHostController,
) {
    val tabs = remember { tabsFor(UserRole.Assistant) }
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    val showBar = currentRoute in tabs.map { it.route }

    fun selectTab(route: String) {
        navController.navigate(route) {
            popUpTo(Routes.A_DASHBOARD) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    fun openSubject(id: Int, name: String) = navController.navigate(Routes.assistantSubjectDetail(id, name))

    Box(modifier = Modifier.fillMaxSize()) {
        NavHost(
            navController = navController,
            startDestination = Routes.A_DASHBOARD,
            modifier = Modifier.fillMaxSize(),
            enterTransition = {
                fadeIn(Motion.enterTween(Motion.Normal)) +
                    slideInVertically(Motion.enterTween(Motion.Normal)) { it / 14 } +
                    scaleIn(Motion.enterTween(Motion.Normal), initialScale = 0.985f)
            },
            exitTransition = { fadeOut(Motion.exitTween(Motion.Fast)) },
        ) {
            composable(Routes.A_DASHBOARD) {
                AssistantDashboardScreen(
                    displayName = displayName,
                    onOpenSubject = { openSubject(it.id, it.name) },
                    onOpenAttendance = { selectTab(Routes.A_ATTENDANCE) },
                )
            }
            composable(Routes.A_SUBJECTS) {
                AssistantSubjectsScreen(onOpenSubject = { openSubject(it.id, it.name) })
            }
            composable(Routes.A_ATTENDANCE) {
                AssistantAttendancePickerScreen(
                    onOpenSubject = { navController.navigate(Routes.assistantSubjectAttendance(it.id, it.name)) },
                )
            }
            composable(Routes.A_SETTINGS) {
                AssistantPlaceholder(
                    title = "Postavke",
                    subtitle = "Nalog, licenca i bezbednost",
                    icon = Icons.Outlined.Settings,
                )
            }

            composable(
                route = Routes.A_SUBJECT_DETAIL,
                arguments = listOf(
                    navArgument("subjectId") { type = NavType.IntType },
                    navArgument("subjectName") { type = NavType.StringType },
                ),
                enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
                exitTransition = { fadeOut(Motion.exitTween(180)) },
                popEnterTransition = { fadeIn(Motion.enterTween(180)) },
                popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
            ) { entry ->
                AssistantSubjectDetailScreen(
                    subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                    subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                    onBack = { navController.popBackStack() },
                )
            }

            composable(
                route = Routes.A_SUBJECT_ATTENDANCE,
                arguments = listOf(
                    navArgument("subjectId") { type = NavType.IntType },
                    navArgument("subjectName") { type = NavType.StringType },
                ),
                enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
                exitTransition = { fadeOut(Motion.exitTween(180)) },
                popEnterTransition = { fadeIn(Motion.enterTween(180)) },
                popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
            ) { entry ->
                AssistantSubjectAttendanceScreen(
                    subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                    subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                    onBack = { navController.popBackStack() },
                )
            }
        }

        if (showBar) {
            GlassBottomBar(
                current = currentRoute ?: Routes.A_DASHBOARD,
                tabs = tabs,
                onSelect = { route -> selectTab(route) },
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(bottom = 12.dp),
            )
        }

        val online by rememberIsOnline()
        AnimatedVisibility(
            visible = !online,
            enter = slideInVertically(Motion.enterTween(Motion.Normal)) { -it } + fadeIn(Motion.enterTween(Motion.Normal)),
            exit = slideOutVertically(Motion.exitTween(Motion.Fast)) { -it } + fadeOut(Motion.exitTween(Motion.Fast)),
            modifier = Modifier.align(Alignment.TopCenter).statusBarsPadding(),
        ) {
            OfflineBanner()
        }
    }
}
