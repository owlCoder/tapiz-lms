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
import androidx.navigation.compose.rememberNavController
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

/**
 * The authenticated area: four tabs behind a floating glass bar, plus a
 * subject-detail destination that lives in the same nav graph.
 */
@Composable
fun MainScaffold(
    displayName: String,
    onLoggedOut: () -> Unit,
    navController: NavHostController = rememberNavController(),
    badgeVm: NotificationBadgeViewModel = hiltViewModel(),
) {
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    val showBar = currentRoute in TabItem.entries.map { it.route }
    val unreadCount by badgeVm.unread.collectAsStateWithLifecycle()

    // Command-palette search + notifications overlays (Home top-bar icons).
    var searchOpen by rememberSaveable { mutableStateOf(false) }
    var notifOpen by rememberSaveable { mutableStateOf(false) }
    // QR scanner + change-password are overlays (full-bleed / bottom-sheet) rather
    // than nav destinations, so they float above the current tab.
    var scanOpen by rememberSaveable { mutableStateOf(false) }
    var changePasswordOpen by rememberSaveable { mutableStateOf(false) }
    val onScan = { scanOpen = true }

    // System back closes any open overlay first (in priority order) instead of
    // popping the nav back-stack, so back behaves as "dismiss this surface".
    BackHandler(enabled = scanOpen) { scanOpen = false }
    BackHandler(enabled = changePasswordOpen) { changePasswordOpen = false }
    BackHandler(enabled = notifOpen) { notifOpen = false }
    BackHandler(enabled = searchOpen) { searchOpen = false }

    // Refresh the bell badge whenever we return to a tab so it reflects the
    // latest unread state, and again when the notifications sheet closes (the
    // user may have marked items read inside it).
    LaunchedEffect(currentRoute) { if (currentRoute != null) badgeVm.refresh() }
    LaunchedEffect(notifOpen) { if (!notifOpen) badgeVm.refresh() }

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
        targetValue = if (searchOpen || notifOpen || changePasswordOpen || scanOpen) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "overlayBackdropBlur",
    )

    Box(modifier = Modifier.fillMaxSize()) {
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
                    onGoSubjects = { selectTab(Routes.SUBJECTS) },
                    onGoAttendance = { selectTab(Routes.ATTENDANCE) },
                    onNotifications = { notifOpen = true },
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
                    onChangePassword = { changePasswordOpen = true },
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

        // Notifications bottom-sheet — slides up over a blurred backdrop.
        NotificationsOverlay(
            visible = notifOpen,
            onDismiss = { notifOpen = false },
        )

        // Change-password bottom-sheet — opened from Settings.
        ChangePasswordOverlay(
            visible = changePasswordOpen,
            onDismiss = { changePasswordOpen = false },
        )

        // QR scanner — a bottom-sheet overlay (bounded camera + status cards),
        // opened from Home / Attendance check-in / Settings login QR. Both the
        // attendance check-in and the web-login flows share this one sheet.
        SheetOverlay(
            visible = scanOpen,
            title = "QR skener",
            onDismiss = { scanOpen = false },
            heightFraction = null,  // wrap the compact scanner content (not full height)
        ) {
            ScanSheetContent(onDone = { scanOpen = false })
        }

        // Offline strip — slides down from the top edge only while there's no
        // internet, so reads silently degrade to cached data instead of failing.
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
