
package rs.tapizlms.app.ui.navigation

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
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.NavType
import androidx.navigation.navArgument
import rs.tapizlms.app.core.rememberIsOnline
import rs.tapizlms.app.data.model.FeatureKeys
import rs.tapizlms.app.ui.gating.LocalEntitlements
import rs.tapizlms.app.ui.gating.ProvideEntitlements
import rs.tapizlms.app.ui.gating.UpsellSheet
import rs.tapizlms.app.ui.attendance.AttendanceScreen
import rs.tapizlms.app.ui.attendance.ScanSheetContent
import rs.tapizlms.app.ui.auth.ChangePasswordOverlay
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.HelpTooltipOverlay
import rs.tapizlms.app.ui.components.LocalChromeHazeState
import rs.tapizlms.app.ui.components.OfflineBanner
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.home.HomeScreen
import rs.tapizlms.app.ui.news.NewsScreen
import rs.tapizlms.app.ui.notifications.NotificationBadgeViewModel
import rs.tapizlms.app.ui.notifications.NotificationsOverlay
import rs.tapizlms.app.ui.profile.ProfileOverlay
import rs.tapizlms.app.ui.quiz.QuizAttemptScreen
import rs.tapizlms.app.ui.scores.ScoresScreen
import rs.tapizlms.app.ui.search.SearchOverlay
import rs.tapizlms.app.ui.settings.AboutScreen
import rs.tapizlms.app.ui.settings.SecurityOverlay
import rs.tapizlms.app.ui.settings.SettingsScreen
import rs.tapizlms.app.ui.subjects.SubjectDetailScreen
import rs.tapizlms.app.ui.subjects.SubjectsScreen
import rs.tapizlms.app.ui.theme.Motion

/**
 * Entry point for the authenticated area. Dispatches to the role-specific
 * scaffold so each role's navigation, tabs and overlays stay isolated rather
 * than branching all over one giant composable.
 */
@Composable
fun MainScaffold(
    displayName: String,
    role: UserRole,
    onLoggedOut: () -> Unit,
    navController: NavHostController,
) {
    // Resolve feature entitlements once for the whole authenticated tree so any
    // screen (student or assistant) can gate via LocalEntitlements.hasFeature(...).
    ProvideEntitlements {
        when (role) {
            UserRole.Student -> StudentScaffold(displayName, onLoggedOut, navController)
            UserRole.Assistant -> AssistantScaffold(displayName, onLoggedOut, navController)
        }
    }
}

/**
 * The student authenticated area: four tabs behind a floating glass bar, plus a
 * subject-detail destination that lives in the same nav graph.
 */
@Composable
private fun StudentScaffold(
    displayName: String,
    onLoggedOut: () -> Unit,
    navController: NavHostController,
    badgeVm: NotificationBadgeViewModel = hiltViewModel(),
) {
    val studentTabs = remember { tabsFor(UserRole.Student) }
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    val showBar = currentRoute in studentTabs.map { it.route }
    val pageHeader = studentTabPageHeader(currentRoute)
    val unreadCount by badgeVm.unread.collectAsStateWithLifecycle()
    val chromeHazeState = remember { HazeState() }

    // Command-palette search + notifications overlays (Home top-bar icons).
    var searchOpen by rememberSaveable { mutableStateOf(false) }
    var notifOpen by rememberSaveable { mutableStateOf(false) }
    // QR scanner + change-password are overlays (full-bleed / bottom-sheet) rather
    // than nav destinations, so they float above the current tab.
    var scanOpen by rememberSaveable { mutableStateOf(false) }
    var changePasswordOpen by rememberSaveable { mutableStateOf(false) }
    var profileOpen by rememberSaveable { mutableStateOf(false) }
    var securityOpen by rememberSaveable { mutableStateOf(false) }
    // Page-help tooltip (the top-right "?" on each page). Lifted here so the blur
    // covers the whole scaffold including the bottom nav bar.
    var helpInfo by remember { mutableStateOf<HelpInfo?>(null) }
    val onScan = { scanOpen = true }

    // Notifications are plan-gated (web parity): on a plan without them the bell
    // opens the upsell instead of the overlay.
    val notificationsUnlocked = LocalEntitlements.current.hasFeature(FeatureKeys.NOTIFICATIONS)
    var upsellFeature by remember { mutableStateOf<String?>(null) }

    // System back closes any open overlay first (in priority order) instead of
    // popping the nav back-stack, so back behaves as "dismiss this surface".
    BackHandler(enabled = scanOpen) { scanOpen = false }
    BackHandler(enabled = changePasswordOpen) { changePasswordOpen = false }
    BackHandler(enabled = securityOpen) { securityOpen = false }
    BackHandler(enabled = profileOpen) { profileOpen = false }
    BackHandler(enabled = helpInfo != null) { helpInfo = null }
    BackHandler(enabled = notifOpen) { notifOpen = false }
    BackHandler(enabled = searchOpen) { searchOpen = false }
    BackHandler(enabled = upsellFeature != null) { upsellFeature = null }

    // Refresh the bell badge whenever we return to a tab so it reflects the
    // latest unread state, and again when the notifications sheet closes (the
    // user may have marked items read inside it).
    LaunchedEffect(currentRoute, notifOpen) {
        if (currentRoute != null && !notifOpen) badgeVm.refresh()
    }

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
        targetValue = if (searchOpen || notifOpen || changePasswordOpen || securityOpen || scanOpen || profileOpen || helpInfo != null || upsellFeature != null) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "overlayBackdropBlur",
    )

    CompositionLocalProvider(LocalChromeHazeState provides chromeHazeState) {
      Box(modifier = Modifier.fillMaxSize()) {
        AuthenticatedNavHost(
            navController = navController,
            displayName = displayName,
            unreadCount = unreadCount,
            backdropBlur = backdropBlur,
            chromeHazeState = chromeHazeState,
            showBottomBar = showBar && currentRoute != Routes.HOME,
            onScan = onScan,
            onSelectTab = ::selectTab,
            onOpenNotifications = {
                if (notificationsUnlocked) notifOpen = true
                else upsellFeature = FeatureKeys.NOTIFICATIONS
            },
            onOpenSearch = { searchOpen = true },
            onOpenProfile = { profileOpen = true },
        )

        pageHeader?.let {
            ScaffoldTabPageHeader(
                spec = it,
                hazeState = chromeHazeState,
                onShowHelp = { info -> helpInfo = info },
                modifier = Modifier.align(Alignment.TopCenter).blur(backdropBlur),
            )
        }

        if (showBar) {
            // Floating pill nav bar above the system gesture area.
            GlassBottomBar(
                current = currentRoute ?: Routes.HOME,
                tabs = studentTabs,
                hazeState = chromeHazeState,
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

        // Profile bottom-sheet — opened from the Home top-bar avatar. Its menu
        // opens change-password and the security overlay; those render AFTER the
        // profile so they stack on top, and dismissing them returns to the profile.
        ProfileOverlay(
            visible = profileOpen,
            onDismiss = { profileOpen = false },
            onChangePassword = { changePasswordOpen = true },
            onOpenSecurity = { securityOpen = true },
            onLoggedOut = onLoggedOut,
        )

        // Change-password bottom-sheet — opened from the Profile sheet (stacks above it).
        ChangePasswordOverlay(
            visible = changePasswordOpen,
            onDismiss = { changePasswordOpen = false },
        )

        // Account-security bottom-sheet (2FA + danger zone), opened from Profile.
        SecurityOverlay(
            visible = securityOpen,
            onDismiss = { securityOpen = false },
            onDeactivated = onLoggedOut,
        )

        // Page-help tooltip — drawn above everything (incl. the nav bar) so only
        // it stays sharp while the rest is blurred + dimmed.
        HelpTooltipOverlay(
            visible = helpInfo != null,
            title = helpInfo?.title.orEmpty(),
            message = helpInfo?.message.orEmpty(),
            onDismiss = { helpInfo = null },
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

        // Upsell for a plan-gated quick action (e.g. notifications bell).
        UpsellSheet(featureKey = upsellFeature, onDismiss = { upsellFeature = null })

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
}
