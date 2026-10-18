
package rs.tapizlabs.lms.ui.navigation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.NavType
import androidx.navigation.navArgument
import rs.tapizlabs.lms.ui.attendance.AttendanceScreen
import rs.tapizlabs.lms.ui.calendar.StudentCalendarScreen
import rs.tapizlabs.lms.ui.home.HomeScreen
import rs.tapizlabs.lms.ui.news.NewsScreen
import rs.tapizlabs.lms.ui.quiz.QuizAttemptScreen
import rs.tapizlabs.lms.ui.scores.ScoresScreen
import rs.tapizlabs.lms.ui.settings.AppLockSettingsViewModel
import rs.tapizlabs.lms.ui.settings.SettingsScreen
import rs.tapizlabs.lms.ui.subjects.SubjectDetailScreen
import rs.tapizlabs.lms.ui.subjects.SubjectsScreen

/** Authenticated destination graph, kept separate from scaffold/overlay state. */
@Composable
internal fun AuthenticatedNavHost(
    navController: NavHostController,
    displayName: String,
    unreadCount: Int,
    chromeHazeState: HazeState,
    showBottomBar: Boolean,
    onScan: () -> Unit,
    onScanLogin: () -> Unit,
    onMyQr: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenSearch: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenAbout: () -> Unit,
    onHomeOverlayVisibilityChanged: (Boolean) -> Unit,
    appLockVm: AppLockSettingsViewModel,
) {
    fun openSubject(id: Int, name: String) = navController.navigate(Routes.subjectDetail(id, name))
    NavHost(
        navController = navController,
        startDestination = Routes.HOME,
        // Blur is applied once by the scaffold's wrapper Box (smooth single pass),
        // so the host itself doesn't blur — it only feeds the chrome haze source.
        modifier = Modifier
            .fillMaxSize()
            .then(if (showBottomBar) Modifier.hazeSource(chromeHazeState) else Modifier),
        // Tab change: gentle fade + slight rise (shared with the assistant graph).
        enterTransition = { tabEnter() },
        exitTransition = { tabExit() },
    ) {
        composable(Routes.HOME) {
            HomeScreen(
                displayName = displayName,
                notificationCount = unreadCount,
                onOpenSubject = { openSubject(it.id, it.name) },
                onNotifications = onOpenNotifications,
                onAvatar = onOpenProfile,
                onGoScores = { navController.navigate(Routes.SCORES) },
                onGoCalendar = { navController.navigate(Routes.CALENDAR) },
                onSearch = onOpenSearch,
                onGoWeek = { navController.navigate(Routes.WEEK) },
                onGoNews = { navController.navigate(Routes.NEWS) },
                onOverlayVisibilityChanged = onHomeOverlayVisibilityChanged,
            )
        }
        composable(Routes.SUBJECTS) {
            SubjectsScreen(onOpenSubject = { openSubject(it.id, it.name) })
        }
        composable(Routes.ATTENDANCE) { AttendanceScreen(onScan = onScan, onMyQr = onMyQr) }
        composable(Routes.SETTINGS) {
            SettingsScreen(
                onOpenAbout = onOpenAbout,
                onScanLogin = onScanLogin,
                onOpenProfile = onOpenProfile,
                appLockVm = appLockVm,
            )
        }

        composable(Routes.WEEK, enterTransition = { detailEnter() }, exitTransition = { detailExit() }, popEnterTransition = { detailPopEnter() }, popExitTransition = { detailPopExit() }) {
            rs.tapizlabs.lms.ui.agenda.WeekScreen(
                onBack = { navController.popBackStack() },
                onSubject = { navController.navigate(Routes.subjectDetail(it.id, it.name, it.tab)) },
            )
        }

        // Ecosystem news — opens from All tools.
        composable(
            Routes.NEWS,
            enterTransition = { detailEnter() },
            exitTransition = { detailExit() },
            popEnterTransition = { detailPopEnter() },
            popExitTransition = { detailPopExit() },
        ) {
            NewsScreen(onBack = { navController.popBackStack() })
        }

        // Moji poeni (score sheets) — opens from a Home quick action.
        composable(
            Routes.SCORES,
            enterTransition = { detailEnter() },
            exitTransition = { detailExit() },
            popEnterTransition = { detailPopEnter() },
            popExitTransition = { detailPopExit() },
        ) {
            ScoresScreen(onBack = { navController.popBackStack() })
        }

        // Kalendar (student session calendar) — opens from a Home quick action.
        composable(
            Routes.CALENDAR,
            enterTransition = { detailEnter() },
            exitTransition = { detailExit() },
            popEnterTransition = { detailPopEnter() },
            popExitTransition = { detailPopExit() },
        ) {
            StudentCalendarScreen(onBack = { navController.popBackStack() })
        }

        // (Account security — 2FA, TOTP, deactivate — is now a bottom-sheet overlay
        // opened from the Profile sheet, see SecurityOverlay in MainScaffold.)

        composable(
            route = Routes.SUBJECT_DETAIL,
            arguments = listOf(
                navArgument("subjectId") { type = NavType.IntType },
                navArgument("subjectName") { type = NavType.StringType },
                navArgument("tab") { type = NavType.StringType; defaultValue = "Termini" },
            ),
            // Detail slides in from the right; back slides it out to the right.
            enterTransition = { detailEnter() },
            exitTransition = { detailExit() },
            popEnterTransition = { detailPopEnter() },
            popExitTransition = { detailPopExit() },
        ) { entry ->
            SubjectDetailScreen(
                subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                onBack = { navController.popBackStack() },
                onOpenQuiz = { quizId -> navController.navigate(Routes.quizAttempt(quizId)) },
                initialTab = entry.arguments?.getString("tab") ?: "Termini",
            )
        }

        composable(
            route = Routes.QUIZ_ATTEMPT,
            arguments = listOf(navArgument("quizId") { type = NavType.IntType }),
            enterTransition = { detailEnter() },
            exitTransition = { detailExit() },
            popEnterTransition = { detailPopEnter() },
            popExitTransition = { detailPopExit() },
        ) { entry ->
            QuizAttemptScreen(
                quizId = entry.arguments?.getInt("quizId") ?: 0,
                onBack = { navController.popBackStack() },
            )
        }
    }
}
