package site.tapiz.student.ui.navigation

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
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
import androidx.navigation.compose.rememberNavController
import androidx.navigation.NavType
import androidx.navigation.navArgument
import site.tapiz.student.ui.attendance.AttendanceScreen
import site.tapiz.student.ui.auth.ChangePasswordScreen
import site.tapiz.student.ui.home.HomeScreen
import site.tapiz.student.ui.news.NewsScreen
import site.tapiz.student.ui.notifications.NotificationBadgeViewModel
import site.tapiz.student.ui.notifications.NotificationsScreen
import site.tapiz.student.ui.profile.ProfileScreen
import site.tapiz.student.ui.quiz.QuizAttemptScreen
import site.tapiz.student.ui.scores.ScoresScreen
import site.tapiz.student.ui.search.SearchOverlay
import site.tapiz.student.ui.settings.AboutScreen
import site.tapiz.student.ui.settings.SecurityScreen
import site.tapiz.student.ui.settings.SettingsScreen
import site.tapiz.student.ui.subjects.SubjectDetailScreen
import site.tapiz.student.ui.subjects.SubjectsScreen

/**
 * The authenticated area: four tabs behind a floating glass bar, plus a
 * subject-detail destination that lives in the same nav graph.
 */
@Composable
fun MainScaffold(
    displayName: String,
    onLoggedOut: () -> Unit,
    onScan: () -> Unit,
    navController: NavHostController = rememberNavController(),
    badgeVm: NotificationBadgeViewModel = hiltViewModel(),
) {
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    val showBar = currentRoute in TabItem.entries.map { it.route }
    val unreadCount by badgeVm.unread.collectAsStateWithLifecycle()

    // Command-palette search overlay (opened from the Home top-bar icon).
    var searchOpen by rememberSaveable { mutableStateOf(false) }

    // Refresh the bell badge whenever we return to a tab (e.g. after viewing /
    // marking notifications) so it reflects the latest unread state.
    LaunchedEffect(currentRoute) { if (currentRoute != null) badgeVm.refresh() }

    fun openSubject(id: Int, name: String) = navController.navigate(Routes.subjectDetail(id, name))

    // One canonical way to switch tabs — used by both the bottom bar AND the
    // Home quick shortcuts, so the back stack stays consistent. Without this,
    // shortcutting Home → Subjects pushed Subjects on top of Home and the Home
    // tab couldn't return to itself.
    fun selectTab(route: String) {
        navController.navigate(route) {
            popUpTo(Routes.HOME) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    // Soft blur on everything behind the search overlay, animated in/out so the
    // command palette feels like it floats above a frosted backdrop (blur is a
    // no-op below API 31, where it simply stays sharp).
    val backdropBlur by animateDpAsState(
        targetValue = if (searchOpen) 14.dp else 0.dp,
        animationSpec = tween(200),
        label = "searchBackdropBlur",
    )

    Box(modifier = Modifier.fillMaxSize()) {
        NavHost(
            navController = navController,
            startDestination = Routes.HOME,
            modifier = Modifier.fillMaxSize().blur(backdropBlur),
            // Smooth tab change: gentle fade + slight upward rise + scale-in.
            enterTransition = {
                fadeIn(tween(260)) + slideInVertically(tween(260)) { it / 14 } + scaleIn(tween(260), initialScale = 0.985f)
            },
            exitTransition = { fadeOut(tween(160)) },
        ) {
            composable(Routes.HOME) {
                HomeScreen(
                    displayName = displayName,
                    notificationCount = unreadCount,
                    onOpenSubject = { openSubject(it.id, it.name) },
                    onScan = onScan,
                    onGoSubjects = { selectTab(Routes.SUBJECTS) },
                    onGoAttendance = { selectTab(Routes.ATTENDANCE) },
                    onNotifications = { navController.navigate(Routes.NOTIFICATIONS) },
                    onAvatar = { navController.navigate(Routes.PROFILE) },
                    onOpenNews = { navController.navigate(Routes.NEWS) },
                    onGoScores = { navController.navigate(Routes.SCORES) },
                    onSearch = { searchOpen = true },
                )
            }
            composable(Routes.SUBJECTS) {
                SubjectsScreen(onOpenSubject = { openSubject(it.id, it.name) })
            }
            composable(Routes.ATTENDANCE) { AttendanceScreen(onScan = onScan) }
            composable(Routes.SETTINGS) {
                SettingsScreen(
                    onOpenAbout = { navController.navigate(Routes.ABOUT) },
                    onChangePassword = { navController.navigate(Routes.CHANGE_PASSWORD) },
                    onOpenSecurity = { navController.navigate(Routes.SECURITY) },
                )
            }
            composable(
                Routes.ABOUT,
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
            ) {
                AboutScreen(onBack = { navController.popBackStack() })
            }

            // Notifications open from the bell in the top bar — slide-in detail.
            composable(
                Routes.NOTIFICATIONS,
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
            ) {
                NotificationsScreen(onBack = { navController.popBackStack() })
            }

            // Ecosystem news — opens from the Home "Novosti" section.
            composable(
                Routes.NEWS,
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
            ) {
                NewsScreen(onBack = { navController.popBackStack() })
            }

            // Moji poeni (score sheets) — opens from a Home quick action.
            composable(
                Routes.SCORES,
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
            ) {
                ScoresScreen(onBack = { navController.popBackStack() })
            }

            // Change password — opens from Settings.
            composable(
                Routes.CHANGE_PASSWORD,
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
            ) {
                ChangePasswordScreen(onBack = { navController.popBackStack() })
            }

            // Account security — 2FA, TOTP, deactivate.
            composable(
                Routes.SECURITY,
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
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
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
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
                    slideInHorizontally(tween(280)) { it } + fadeIn(tween(280))
                },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = {
                    slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260))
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
                enterTransition = { slideInHorizontally(tween(280)) { it } + fadeIn(tween(280)) },
                exitTransition = { fadeOut(tween(180)) },
                popEnterTransition = { fadeIn(tween(180)) },
                popExitTransition = { slideOutHorizontally(tween(260)) { it } + fadeOut(tween(260)) },
            ) { entry ->
                QuizAttemptScreen(
                    quizId = entry.arguments?.getInt("quizId") ?: 0,
                    onBack = { navController.popBackStack() },
                )
            }
        }

        if (showBar) {
            // Floating pill nav bar above the system gesture area.
            GlassBottomBar(
                current = currentRoute ?: Routes.HOME,
                onSelect = { route -> selectTab(route) },
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(bottom = 12.dp)
                    .blur(backdropBlur),
            )
        }

        // Command-palette search — drops over everything, dims the background.
        SearchOverlay(
            visible = searchOpen,
            onDismiss = { searchOpen = false },
            onOpenSubject = { openSubject(it.id, it.name) },
        )
    }
}
