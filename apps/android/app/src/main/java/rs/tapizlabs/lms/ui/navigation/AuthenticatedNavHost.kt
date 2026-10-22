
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
    onSettingsOverlayVisibilityChanged: (Boolean) -> Unit,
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
                onOpenSubjectTab = { subject, tab ->
                    navController.navigate(if (tab == "Objave") Routes.posts(subject.id) else if (tab == "Materijali") Routes.materials(subject.id) else if (tab == "Prakticni") Routes.practical(subject.id) else Routes.subjectDetail(subject.id, subject.name, tab))
                },
                onNotifications = onOpenNotifications,
                onAvatar = onOpenProfile,
                onGoSubjects = { navController.navigate(Routes.SUBJECTS) },
                onGoLearning = { navController.navigate(Routes.learning(it)) },
                onGoCalendar = { navController.navigate(Routes.CALENDAR) },
                onSearch = onOpenSearch,
                onGoWeek = { navController.navigate(Routes.WEEK) },
                onGoNews = { navController.navigate(Routes.NEWS) },
                onOverlayVisibilityChanged = onHomeOverlayVisibilityChanged,
            )
        }
        composable(Routes.SUBJECTS) {
            SubjectsScreen(onOpenSubject = { openSubject(it.id, it.name) }, onBack = { navController.popBackStack() })
        }
        composable(Routes.ATTENDANCE) { AttendanceScreen(onScan = onScan, onMyQr = onMyQr) }
        composable(Routes.SETTINGS) {
            SettingsScreen(
                onOpenAbout = onOpenAbout,
                onScanLogin = onScanLogin,
                onOpenProfile = onOpenProfile,
                onOpenNotificationPreferences = { navController.navigate(Routes.NOTIFICATION_PREFERENCES) },
                onOpenAccountAccess = { navController.navigate(Routes.ACCOUNT_ACCESS) },
                appLockVm = appLockVm,
                onOverlayVisibilityChanged = onSettingsOverlayVisibilityChanged,
            )
        }

        composable(
            Routes.LEARNING,
            arguments = listOf(navArgument("subjectId") { type = NavType.IntType; defaultValue = -1 }),
        ) { entry ->
            val mode = entry.arguments?.getString("mode").orEmpty()
            if (mode in setOf("exams", "flashcards", "syllabus", "team", "transcript", "academic-calendar")) {
                rs.tapizlabs.lms.ui.learning.LearningScreen(
                    mode, { navController.popBackStack() },
                    entry.arguments?.getInt("subjectId")?.takeIf { it > 0 },
                )
            }
        }

        composable(Routes.ACCOUNT_ACCESS) { rs.tapizlabs.lms.ui.accountaccess.AccountAccessScreen(onBack = { navController.popBackStack() }) }
        composable(Routes.NOTIFICATION_PREFERENCES) {
                rs.tapizlabs.lms.ui.notifications.NotificationPreferencesScreen(onBack = { navController.popBackStack() })
            }
            composable(Routes.PRACTICAL, arguments = listOf(navArgument("subjectId") { type = NavType.IntType })) { entry ->
                rs.tapizlabs.lms.ui.practical.PracticalScreen(entry.arguments?.getInt("subjectId") ?: 0, { navController.popBackStack() })
            }
            composable(Routes.MATERIALS, arguments = listOf(navArgument("subjectId") { type = NavType.IntType })) { entry ->
                rs.tapizlabs.lms.ui.materials.MaterialsScreen(entry.arguments?.getInt("subjectId") ?: 0, { navController.popBackStack() })
            }
            composable(Routes.POSTS, arguments = listOf(navArgument("subjectId") { type = NavType.IntType })) { entry ->
            rs.tapizlabs.lms.ui.posts.PostsScreen(entry.arguments?.getInt("subjectId") ?: 0, { navController.popBackStack() })
        }

        composable(Routes.WEEK, enterTransition = { detailEnter() }, exitTransition = { detailExit() }, popEnterTransition = { detailPopEnter() }, popExitTransition = { detailPopExit() }) {
            rs.tapizlabs.lms.ui.agenda.WeekScreen(
                onBack = { navController.popBackStack() },
                onSubject = { navController.navigate(Routes.subjectDetail(it.id, it.name, it.tab)) },
                onLearning = { mode, id -> navController.navigate(if (mode == "materials") Routes.materials(id) else if (mode == "practical") Routes.practical(id) else Routes.learning(mode, id)) },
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

        // Moji poeni (score sheets) — second student bottom-bar tab.
        composable(Routes.SCORES) { ScoresScreen() }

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
                onOpenLearning = { mode, id -> navController.navigate(if (mode == "materials") Routes.materials(id) else if (mode == "practical") Routes.practical(id) else Routes.learning(mode, id)) },
                onOpenPosts = { navController.navigate(Routes.posts(it)) },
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
