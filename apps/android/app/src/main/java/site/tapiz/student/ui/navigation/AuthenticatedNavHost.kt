
package site.tapiz.student.ui.navigation

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateDpAsState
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
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.NavType
import androidx.navigation.navArgument
import site.tapiz.student.core.rememberIsOnline
import site.tapiz.student.ui.attendance.AttendanceScreen
import site.tapiz.student.ui.attendance.ScanSheetContent
import site.tapiz.student.ui.auth.ChangePasswordOverlay
import site.tapiz.student.ui.components.OfflineBanner
import site.tapiz.student.ui.components.SheetOverlay
import site.tapiz.student.ui.home.HomeScreen
import site.tapiz.student.ui.news.NewsScreen
import site.tapiz.student.ui.notifications.NotificationBadgeViewModel
import site.tapiz.student.ui.notifications.NotificationsOverlay
import site.tapiz.student.ui.profile.ProfileScreen
import site.tapiz.student.ui.quiz.QuizAttemptScreen
import site.tapiz.student.ui.scores.ScoresScreen
import site.tapiz.student.ui.search.SearchOverlay
import site.tapiz.student.ui.settings.AboutScreen
import site.tapiz.student.ui.settings.SecurityScreen
import site.tapiz.student.ui.settings.SettingsScreen
import site.tapiz.student.ui.subjects.SubjectDetailScreen
import site.tapiz.student.ui.subjects.SubjectsScreen
import site.tapiz.student.ui.theme.Motion

/** Authenticated destination graph, kept separate from scaffold/overlay state. */
@Composable
internal fun AuthenticatedNavHost(
    navController: NavHostController,
    displayName: String,
    unreadCount: Int,
    backdropBlur: androidx.compose.ui.unit.Dp,
    onScan: () -> Unit,
    onSelectTab: (String) -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenSearch: () -> Unit,
    onChangePassword: () -> Unit,
    onLoggedOut: () -> Unit,
) {
    fun openSubject(id: Int, name: String) = navController.navigate(Routes.subjectDetail(id, name))
    NavHost(
        navController = navController,
        startDestination = Routes.HOME,
        modifier = Modifier.fillMaxSize().blur(backdropBlur),
        // Smooth tab change: gentle fade + slight upward rise + scale-in.
        enterTransition = {
            fadeIn(Motion.enterTween(Motion.Normal)) + slideInVertically(Motion.enterTween(Motion.Normal)) { it / 14 } + scaleIn(Motion.enterTween(Motion.Normal), initialScale = 0.985f)
        },
        exitTransition = { fadeOut(Motion.exitTween(Motion.Fast)) },
    ) {
        composable(Routes.HOME) {
            HomeScreen(
                displayName = displayName,
                notificationCount = unreadCount,
                onOpenSubject = { openSubject(it.id, it.name) },
                onScan = onScan,
                onGoSubjects = { onSelectTab(Routes.SUBJECTS) },
                onGoAttendance = { onSelectTab(Routes.ATTENDANCE) },
                onNotifications = onOpenNotifications,
                onAvatar = { navController.navigate(Routes.PROFILE) },
                onOpenNews = { navController.navigate(Routes.NEWS) },
                onGoScores = { navController.navigate(Routes.SCORES) },
                onSearch = onOpenSearch,
            )
        }
        composable(Routes.SUBJECTS) {
            SubjectsScreen(onOpenSubject = { openSubject(it.id, it.name) })
        }
        composable(Routes.ATTENDANCE) { AttendanceScreen(onScan = onScan) }
        composable(Routes.SETTINGS) {
            SettingsScreen(
                onOpenAbout = { navController.navigate(Routes.ABOUT) },
                onChangePassword = onChangePassword,
                onOpenSecurity = { navController.navigate(Routes.SECURITY) },
                onScanLogin = onScan,
            )
        }
        composable(
            Routes.ABOUT,
            enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
        ) {
            AboutScreen(onBack = { navController.popBackStack() })
        }

        // Ecosystem news — opens from the Home "Novosti" section.
        composable(
            Routes.NEWS,
            enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
        ) {
            NewsScreen(onBack = { navController.popBackStack() })
        }

        // Moji poeni (score sheets) — opens from a Home quick action.
        composable(
            Routes.SCORES,
            enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
        ) {
            ScoresScreen(onBack = { navController.popBackStack() })
        }

        // Account security — 2FA, TOTP, deactivate.
        composable(
            Routes.SECURITY,
            enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
        ) {
            SecurityScreen(
                onBack = { navController.popBackStack() },
                onDeactivated = onLoggedOut,
            )
        }

        // Profile is NOT a tab — it opens from the avatar in the top bar, so
        // it slides in like a detail screen.
        composable(
            Routes.PROFILE,
            enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
        ) {
            ProfileScreen(onLoggedOut = onLoggedOut, onBack = { navController.popBackStack() })
        }

        composable(
            route = Routes.SUBJECT_DETAIL,
            arguments = listOf(
                navArgument("subjectId") { type = NavType.IntType },
                navArgument("subjectName") { type = NavType.StringType },
            ),
            // Detail slides in from the right, back slides out.
            enterTransition = {
                slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280))
            },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = {
                slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260))
            },
        ) { entry ->
            SubjectDetailScreen(
                subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                onBack = { navController.popBackStack() },
                onOpenQuiz = { quizId -> navController.navigate(Routes.quizAttempt(quizId)) },
            )
        }

        composable(
            route = Routes.QUIZ_ATTEMPT,
            arguments = listOf(navArgument("quizId") { type = NavType.IntType }),
            enterTransition = { slideInHorizontally(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)) },
            exitTransition = { fadeOut(Motion.exitTween(180)) },
            popEnterTransition = { fadeIn(Motion.enterTween(180)) },
            popExitTransition = { slideOutHorizontally(Motion.exitTween(260)) { it } + fadeOut(Motion.exitTween(260)) },
        ) { entry ->
            QuizAttemptScreen(
                quizId = entry.arguments?.getInt("quizId") ?: 0,
                onBack = { navController.popBackStack() },
            )
        }
    }
}
