package rs.tapizlabs.lms.ui.navigation

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.navArgument
import rs.tapizlabs.lms.core.rememberIsOnline
import rs.tapizlabs.lms.ui.assistant.analytics.AssistantAnalyticsScreen
import rs.tapizlabs.lms.ui.assistant.attendance.AssistantAttendancePickerScreen
import rs.tapizlabs.lms.ui.assistant.attendance.AssistantSubjectAttendanceScreen
import rs.tapizlabs.lms.ui.assistant.dashboard.AssistantDashboardScreen
import rs.tapizlabs.lms.ui.assistant.forms.AssistantFormDetailScreen
import rs.tapizlabs.lms.ui.assistant.forms.AssistantFormsScreen
import rs.tapizlabs.lms.ui.assistant.officehours.AssistantOfficeHoursScreen
import rs.tapizlabs.lms.ui.assistant.reports.AssistantReportsScreen
import rs.tapizlabs.lms.ui.assistant.settings.AssistantProfileOverlay
import rs.tapizlabs.lms.ui.assistant.settings.AssistantSettingsScreen
import rs.tapizlabs.lms.ui.assistant.settings.LicenseDetailOverlay
import rs.tapizlabs.lms.ui.assistant.subjects.AssistantStudentsScreen
import rs.tapizlabs.lms.ui.assistant.subjects.AssistantSubjectDetailScreen
import rs.tapizlabs.lms.ui.assistant.subjects.AssistantSubjectsScreen
import rs.tapizlabs.lms.ui.assistant.todos.AssistantTodosScreen
import rs.tapizlabs.lms.ui.assistant.attendance.AssistantScanOverlay
import rs.tapizlabs.lms.ui.attendance.ScanSheetContent
import rs.tapizlabs.lms.ui.auth.ChangePasswordOverlay
import rs.tapizlabs.lms.ui.components.LocalChromeHazeState
import rs.tapizlabs.lms.ui.components.OfflineBanner
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.data.model.FeatureKeys
import rs.tapizlabs.lms.ui.gating.LocalEntitlements
import rs.tapizlabs.lms.ui.gating.UpsellSheet
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.settings.AboutOverlay
import rs.tapizlabs.lms.ui.settings.AppLockSettingsViewModel
import rs.tapizlabs.lms.ui.settings.PinSetupSheet
import rs.tapizlabs.lms.ui.settings.SecurityOverlay
import rs.tapizlabs.lms.ui.theme.Motion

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
    appLockVm: AppLockSettingsViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
    val tabs = tabsFor(UserRole.Assistant)
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    var dashboardOverlayOpen by remember { mutableStateOf(false) }
    var settingsOverlayOpen by remember { mutableStateOf(false) }
    val showBar = currentRoute in tabs.map { it.route } && !dashboardOverlayOpen && !settingsOverlayOpen
    val appLockState by appLockVm.state.collectAsStateWithLifecycle()
    val chromeHazeState = remember { HazeState() }

    // Change-password is a bottom-sheet overlay (matches the student flow); the
    // upsell sheet opens when a gated link (forms/analytics) is tapped on a plan
    // that doesn't include it. The profile sheet (avatar) holds the working
    // logout, and the help tooltip backs the per-page "?" buttons.
    var changePasswordOpen by remember { mutableStateOf(false) }
    var securityOpen by remember { mutableStateOf(false) }
    var profileOpen by remember { mutableStateOf(false) }
    var scanOpen by remember { mutableStateOf(false) }
    var scanLoginOpen by remember { mutableStateOf(false) }
    var licenseOpen by remember { mutableStateOf(false) }
    var aboutOpen by remember { mutableStateOf(false) }
    var upsellFeature by remember { mutableStateOf<String?>(null) }

    BackHandler(enabled = changePasswordOpen) { changePasswordOpen = false }
    BackHandler(enabled = securityOpen) { securityOpen = false }
    BackHandler(enabled = profileOpen) { profileOpen = false }
    BackHandler(enabled = scanOpen) { scanOpen = false }
    BackHandler(enabled = scanLoginOpen) { scanLoginOpen = false }
    BackHandler(enabled = licenseOpen) { licenseOpen = false }
    BackHandler(enabled = aboutOpen) { aboutOpen = false }
    BackHandler(enabled = upsellFeature != null) { upsellFeature = null }
    BackHandler(enabled = appLockState.showPinSheet) { appLockVm.closePinSheet() }

    // Soft blur on the content behind any open overlay (student-parity), animated
    // in/out so sheets float over a frosted backdrop (no-op below API 31).

    fun selectTab(route: String) {
        navController.navigate(route) {
            popUpTo(Routes.A_DASHBOARD) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    fun openSubject(id: Int, name: String) = navController.navigate(Routes.assistantSubjectDetail(id, name))

    CompositionLocalProvider(
        LocalChromeHazeState provides chromeHazeState,
    ) {
      Box(modifier = Modifier.fillMaxSize()) {
       // One blurred layer for the whole backdrop (content + header + nav bar) so
       // opening an overlay blurs everything in a single smooth pass. Overlays
       // render after this Box, outside the blur, staying crisp on the frosting.
       Box(modifier = Modifier.fillMaxSize()) {
        NavHost(
            navController = navController,
            startDestination = Routes.A_DASHBOARD,
            modifier = Modifier
                .fillMaxSize()
                .then(if (showBar && currentRoute != Routes.A_DASHBOARD) Modifier.hazeSource(chromeHazeState) else Modifier),
            enterTransition = { tabEnter() },
            exitTransition = { tabExit() },
        ) {
            composable(Routes.A_DASHBOARD) {
                AssistantDashboardScreen(
                    displayName = displayName,
                    onOpenSubject = { openSubject(it.id, it.name) },
                    onOpenForms = { navController.navigate(Routes.A_FORMS) },
                    onFormsLocked = { upsellFeature = FeatureKeys.FORMS },
                    onOpenTodos = { navController.navigate(Routes.A_TODOS) },
                    onOpenOfficeHours = { navController.navigate(Routes.A_OFFICE_HOURS) },
                    onOpenReports = { navController.navigate(Routes.A_REPORTS) },
                    onReportsLocked = { upsellFeature = FeatureKeys.ANALYTICS },
                    onAvatar = { profileOpen = true },
                    onOpenTeams = { navController.navigate(Routes.assistantTeams()) },
                    onOpenCalendar = { navController.navigate(Routes.learning("academic-calendar")) },
                    onOpenNews = { navController.navigate(Routes.NEWS) },
                    onOverlayVisibilityChanged = { dashboardOverlayOpen = it },
                )
            }
            composable(Routes.A_TEAMS, arguments = listOf(navArgument("subjectId") { type = NavType.IntType; defaultValue = 0 })) { entry ->
                rs.tapizlabs.lms.ui.assistant.teams.AssistantTeamsScreen(
                    initialSubjectId = entry.arguments?.getInt("subjectId") ?: 0,
                    onBack = { navController.popBackStack() },
                )
            }
            composable(Routes.A_SUBJECTS) {
                AssistantSubjectsScreen(
                    onOpenSubject = { openSubject(it.id, it.name) },
                )
            }
            composable(Routes.A_ATTENDANCE) {
                AssistantAttendancePickerScreen(
                    onOpenSubject = { navController.navigate(Routes.assistantSubjectAttendance(it.id, it.name)) },
                )
            }
            composable(Routes.A_SETTINGS) {
                AssistantSettingsScreen(
                    onOpenAbout = { aboutOpen = true },
                    onScanLogin = { scanLoginOpen = true },
                    onOpenLicense = { licenseOpen = true },
                    onOpenProfile = { profileOpen = true },
                    onOpenAccountAccess = { navController.navigate(Routes.ACCOUNT_ACCESS) },
                    onOpenNotificationPreferences = { navController.navigate(Routes.NOTIFICATION_PREFERENCES) },
                    appLockVm = appLockVm,
                    onOverlayVisibilityChanged = { settingsOverlayOpen = it },
                )
            }

            composable(Routes.ACCOUNT_ACCESS) { rs.tapizlabs.lms.ui.accountaccess.AccountAccessScreen(onBack = { navController.popBackStack() }) }
            composable(Routes.LEARNING) {
                rs.tapizlabs.lms.ui.learning.LearningScreen("academic-calendar", { navController.popBackStack() })
            }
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
            composable(
                route = Routes.A_SUBJECT_DETAIL,
                arguments = listOf(
                    navArgument("subjectId") { type = NavType.IntType },
                    navArgument("subjectName") { type = NavType.StringType },
                ),
                enterTransition = { detailEnter() },
                exitTransition = { detailExit() },
                popEnterTransition = { detailPopEnter() },
                popExitTransition = { detailPopExit() },
            ) { entry ->
                val id = entry.arguments?.getInt("subjectId") ?: 0
                val name = entry.arguments?.getString("subjectName").orEmpty()
                AssistantSubjectDetailScreen(
                    subjectId = id,
                    subjectName = name,
                    onBack = { navController.popBackStack() },
                    onOpenTeams = { navController.navigate(Routes.assistantTeams(id)) },
                    onOpenPractical = { navController.navigate(Routes.practical(id)) },
                    onOpenMaterials = { navController.navigate(Routes.materials(id)) },
                    onOpenPosts = { navController.navigate(Routes.posts(id)) },
                    onOpenStudents = { year -> navController.navigate(Routes.assistantSubjectStudents(id, name, year)) },
                    onOpenAttendance = { year -> navController.navigate(Routes.assistantSubjectAttendance(id, name, year)) },
                    onOpenAnalytics = { navController.navigate(Routes.assistantSubjectAnalytics(id, name)) },
                    onAnalyticsLocked = { upsellFeature = FeatureKeys.ANALYTICS },
                    onDocumentsLocked = { upsellFeature = FeatureKeys.DOCUMENTS },
                )
            }

            composable(
                route = Routes.A_SUBJECT_ATTENDANCE,
                arguments = subjectYearArgs(),
                enterTransition = { detailEnter() },
                exitTransition = { detailExit() },
                popEnterTransition = { detailPopEnter() },
                popExitTransition = { detailPopExit() },
            ) { entry ->
                AssistantSubjectAttendanceScreen(
                    subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                    subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                    academicYear = entry.yearArg(),
                    onBack = { navController.popBackStack() },
                )
            }

            slideComposable(Routes.A_SUBJECT_STUDENTS, subjectYearArgs()) { entry ->
                AssistantStudentsScreen(
                    subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                    subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                    academicYear = entry.yearArg(),
                    onBack = { navController.popBackStack() },
                )
            }

            slideComposable(Routes.A_SUBJECT_ANALYTICS, subjectArgs()) { entry ->
                AssistantAnalyticsScreen(
                    subjectId = entry.arguments?.getInt("subjectId") ?: 0,
                    subjectName = entry.arguments?.getString("subjectName").orEmpty(),
                    onBack = { navController.popBackStack() },
                )
            }

            slideComposable(Routes.A_FORMS) {
                AssistantFormsScreen(
                    onBack = { navController.popBackStack() },
                    onOpenForm = { id, title -> navController.navigate(Routes.assistantFormDetail(id, title)) },
                )
            }

            slideComposable(
                Routes.A_FORM_DETAIL,
                listOf(
                    navArgument("formId") { type = NavType.IntType },
                    navArgument("formTitle") { type = NavType.StringType },
                ),
            ) { entry ->
                AssistantFormDetailScreen(
                    formId = entry.arguments?.getInt("formId") ?: 0,
                    formTitle = entry.arguments?.getString("formTitle").orEmpty(),
                    onBack = { navController.popBackStack() },
                )
            }

            slideComposable(Routes.NEWS) {
                rs.tapizlabs.lms.ui.news.NewsScreen(onBack = { navController.popBackStack() })
            }

            slideComposable(Routes.A_TODOS) {
                AssistantTodosScreen(onBack = { navController.popBackStack() })
            }

            slideComposable(Routes.A_OFFICE_HOURS) {
                AssistantOfficeHoursScreen(onBack = { navController.popBackStack() })
            }

            slideComposable(Routes.A_REPORTS) {
                AssistantReportsScreen(onBack = { navController.popBackStack() })
            }

            // (Security and About are now bottom-sheet overlays opened from Profile/Settings.)
        }

        if (showBar) {
            GlassBottomBar(
                current = currentRoute ?: Routes.A_DASHBOARD,
                tabs = tabs,
                onScan = { scanOpen = true },
                hazeState = chromeHazeState,
                onSelect = { route -> selectTab(route) },
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(bottom = 12.dp),
            )
        }
       }

        // Profile sheet (from the dashboard avatar): identity + account actions +
        // working logout. Sub-overlays render AFTER it so they stack on top and
        // dismissing them returns to the profile sheet (not the dashboard).
        AssistantProfileOverlay(
            visible = profileOpen,
            displayName = displayName,
            onDismiss = { profileOpen = false },
            onChangePassword = { changePasswordOpen = true },
            onOpenSecurity = { securityOpen = true },
            onLoggedOut = onLoggedOut,
        )

        // Change-password bottom-sheet (from profile, stacks above it).
        ChangePasswordOverlay(visible = changePasswordOpen, onDismiss = { changePasswordOpen = false })

        // Account-security bottom-sheet (2FA + danger zone), opened from Profile.
        SecurityOverlay(
            visible = securityOpen,
            onDismiss = { securityOpen = false },
            onDeactivated = onLoggedOut,
        )

        UpsellSheet(featureKey = upsellFeature, onDismiss = { upsellFeature = null })

        // QR scanner — bottom-sheet (shared with the student flow), used here for
        // the tapizlms.vercel.app web-login QR opened from Postavke.
        SheetOverlay(
            visible = scanLoginOpen,
            title = strings.qrScannerTitle,
            onDismiss = { scanLoginOpen = false },
            heightFraction = null,
        ) {
            ScanSheetContent(onDone = { scanLoginOpen = false })
        }

        AssistantScanOverlay(visible = scanOpen, onDismiss = { scanOpen = false })

        // License detail bottom-sheet (opened from Postavke) — rendered here so it
        // floats over the shared blurred backdrop like the other overlays.
        LicenseDetailOverlay(
            entitlements = LocalEntitlements.current,
            visible = licenseOpen,
            onDismiss = { licenseOpen = false },
        )

        // "O aplikaciji" bottom-sheet, opened from Postavke.
        AboutOverlay(visible = aboutOpen, onDismiss = { aboutOpen = false })

        // App-lock PIN setup/change sheet, opened from Postavke — rendered here
        // (not inside AssistantSettingsScreen) so it floats above the floating
        // GlassBottomBar and gets the shared blurred backdrop, student-parity.
        PinSetupSheet(
            visible = appLockState.showPinSheet,
            state = appLockState,
            onDismiss = appLockVm::closePinSheet,
            onNewPinChange = appLockVm::setNewPin,
            onConfirmPinChange = appLockVm::setConfirmPin,
            onSave = appLockVm::savePin,
        )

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
}

/** Subject-route args shared by the per-subject assistant destinations. */
private fun subjectArgs() = listOf(
    navArgument("subjectId") { type = NavType.IntType },
    navArgument("subjectName") { type = NavType.StringType },
)

/** Subject-route args + the academic year carried for the header subtitle. */
private fun subjectYearArgs() = subjectArgs() + navArgument("year") { type = NavType.StringType }

/** Decodes the academic-year nav arg ("-" placeholder → blank). */
private fun androidx.navigation.NavBackStackEntry.yearArg(): String =
    arguments?.getString("year").orEmpty().let { if (it == "-") "" else it }

/**
 * A detail destination with the standard slide-in-from-right transition, to keep
 * the assistant graph's route declarations terse and consistent.
 */
private fun androidx.navigation.NavGraphBuilder.slideComposable(
    route: String,
    arguments: List<androidx.navigation.NamedNavArgument> = emptyList(),
    content: @Composable androidx.compose.animation.AnimatedContentScope.(androidx.navigation.NavBackStackEntry) -> Unit,
) {
    composable(
        route = route,
        arguments = arguments,
        enterTransition = { detailEnter() },
        exitTransition = { detailExit() },
        popEnterTransition = { detailPopEnter() },
        popExitTransition = { detailPopExit() },
        content = content,
    )
}
