
package rs.tapizlabs.lms.ui.navigation

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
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
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import rs.tapizlabs.lms.core.rememberIsOnline
import rs.tapizlabs.lms.data.model.FeatureKeys
import rs.tapizlabs.lms.ui.gating.LocalEntitlements
import rs.tapizlabs.lms.ui.gating.ProvideEntitlements
import rs.tapizlabs.lms.ui.gating.UpsellSheet
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.attendance.MyQrSheetContent
import rs.tapizlabs.lms.ui.attendance.ScanSheetContent
import rs.tapizlabs.lms.ui.auth.ChangePasswordOverlay
import rs.tapizlabs.lms.ui.components.LocalChromeHazeState
import rs.tapizlabs.lms.ui.components.OfflineBanner
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.notifications.NotificationBadgeViewModel
import rs.tapizlabs.lms.ui.notifications.NotificationsOverlay
import rs.tapizlabs.lms.data.model.destination
import rs.tapizlabs.lms.data.model.NotificationDestination
import rs.tapizlabs.lms.ui.profile.ProfileOverlay
import rs.tapizlabs.lms.ui.settings.AboutOverlay
import rs.tapizlabs.lms.ui.search.SearchOverlay
import rs.tapizlabs.lms.ui.settings.AppLockSettingsViewModel
import rs.tapizlabs.lms.ui.settings.PinSetupSheet
import rs.tapizlabs.lms.ui.settings.SecurityOverlay
import rs.tapizlabs.lms.ui.settings.SettingsScreen
import rs.tapizlabs.lms.ui.theme.Motion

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
    appLockVm: AppLockSettingsViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
    val studentTabs = tabsFor(UserRole.Student)
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route
    var homeOverlayOpen by remember { mutableStateOf(false) }
    var settingsOverlayOpen by remember { mutableStateOf(false) }
    val showBar = currentRoute in studentTabs.map { it.route } && !homeOverlayOpen && !settingsOverlayOpen
    val unreadCount by badgeVm.unread.collectAsStateWithLifecycle()
    val appLockState by appLockVm.state.collectAsStateWithLifecycle()
    val chromeHazeState = remember { HazeState() }

    // Command-palette search + notifications overlays (Home top-bar icons).
    var searchOpen by rememberSaveable { mutableStateOf(false) }
    var notifOpen by rememberSaveable { mutableStateOf(false) }
    // QR scanner + change-password are overlays (full-bleed / bottom-sheet) rather
    // than nav destinations, so they float above the current tab.
    var scanOpen by rememberSaveable { mutableStateOf(false) }
    var scanLoginOpen by rememberSaveable { mutableStateOf(false) }
    var myQrOpen by rememberSaveable { mutableStateOf(false) }
    var changePasswordOpen by rememberSaveable { mutableStateOf(false) }
    var profileOpen by rememberSaveable { mutableStateOf(false) }
    var securityOpen by rememberSaveable { mutableStateOf(false) }
    var aboutOpen by rememberSaveable { mutableStateOf(false) }
    val onScan = { scanOpen = true }
    val onMyQr = { myQrOpen = true }

    // Notifications are plan-gated (web parity): on a plan without them the bell
    // opens the upsell instead of the overlay.
    val notificationsUnlocked = LocalEntitlements.current.hasFeature(FeatureKeys.NOTIFICATIONS)
    var upsellFeature by remember { mutableStateOf<String?>(null) }

    // System back closes any open overlay first (in priority order) instead of
    // popping the nav back-stack, so back behaves as "dismiss this surface".
    BackHandler(enabled = scanOpen) { scanOpen = false }
    BackHandler(enabled = scanLoginOpen) { scanLoginOpen = false }
    BackHandler(enabled = myQrOpen) { myQrOpen = false }
    BackHandler(enabled = changePasswordOpen) { changePasswordOpen = false }
    BackHandler(enabled = securityOpen) { securityOpen = false }
    BackHandler(enabled = aboutOpen) { aboutOpen = false }
    BackHandler(enabled = profileOpen) { profileOpen = false }
    BackHandler(enabled = notifOpen) { notifOpen = false }
    BackHandler(enabled = searchOpen) { searchOpen = false }
    BackHandler(enabled = upsellFeature != null) { upsellFeature = null }
    BackHandler(enabled = appLockState.showPinSheet) { appLockVm.closePinSheet() }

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

    CompositionLocalProvider(
        LocalChromeHazeState provides chromeHazeState,
    ) {
      Box(modifier = Modifier.fillMaxSize()) {
        // Everything *behind* an overlay — content and the floating nav bar — is
        // wrapped in ONE blurred layer so the backdrop blurs together as a single,
        // smooth pass (instead of independent `blur` modifiers, which is what made
        // opening an overlay stutter). Overlays render after this box, outside the
        // blur, so they stay crisp on a frosted backdrop.
        Box(modifier = Modifier.fillMaxSize()) {
            AuthenticatedNavHost(
                navController = navController,
                displayName = displayName,
                unreadCount = unreadCount,
                chromeHazeState = chromeHazeState,
                showBottomBar = showBar && currentRoute != Routes.HOME,
                onScan = onScan,
                onScanLogin = { scanLoginOpen = true },
                onMyQr = onMyQr,
                onOpenNotifications = {
                    if (notificationsUnlocked) notifOpen = true
                    else upsellFeature = FeatureKeys.NOTIFICATIONS
                },
                onOpenSearch = { searchOpen = true },
                onOpenProfile = { profileOpen = true },
                onOpenAbout = { aboutOpen = true },
                onHomeOverlayVisibilityChanged = { homeOverlayOpen = it },
                onSettingsOverlayVisibilityChanged = { settingsOverlayOpen = it },
                appLockVm = appLockVm,
            )

            if (showBar) {
                // Floating pill nav bar above the system gesture area.
                GlassBottomBar(
                    current = currentRoute ?: Routes.HOME,
                    tabs = studentTabs,
                    onScan = onScan,
                    hazeState = chromeHazeState,
                    onSelect = { route -> selectTab(route) },
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .navigationBarsPadding()
                        .padding(bottom = 12.dp),
                )
            }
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
            onOpen = { notification ->
                val route = when (val destination = notification.destination()) {
                    NotificationDestination.Scores -> Routes.SCORES
                    is NotificationDestination.SubjectLearning -> if (destination.mode == "practical") Routes.practical(destination.subjectId) else Routes.learning(destination.mode, destination.subjectId)
                    is NotificationDestination.SubjectTab -> Routes.subjectDetail(destination.subjectId, destination.name, destination.tab)
                    null -> null
                }
                if (route != null) { notifOpen = false; navController.navigate(route) }
            },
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

        // "O aplikaciji" bottom-sheet, opened from Settings.
        AboutOverlay(visible = aboutOpen, onDismiss = { aboutOpen = false })

        // App-lock PIN setup/change sheet, opened from Settings — rendered here
        // (not inside SettingsScreen) so it sits above the floating GlassBottomBar
        // and gets the shared blurred backdrop like the other overlays.
        PinSetupSheet(
            visible = appLockState.showPinSheet,
            state = appLockState,
            onDismiss = appLockVm::closePinSheet,
            onNewPinChange = appLockVm::setNewPin,
            onConfirmPinChange = appLockVm::setConfirmPin,
            onSave = appLockVm::savePin,
        )

        // QR scanner — a bottom-sheet overlay (bounded camera + status cards),
        // opened from Home / Attendance check-in / Settings login QR. Both the
        // attendance check-in and the web-login flows share this one sheet.
        SheetOverlay(
            visible = scanOpen,
            title = strings.qrScannerTitle,
            subtitle = strings.studentScanRoleHint,
            onDismiss = { scanOpen = false },
            heightFraction = null,  // wrap the compact scanner content (not full height)
        ) {
            ScanSheetContent(onDone = { scanOpen = false }, attendanceOnly = true)
        }

        SheetOverlay(visible = scanLoginOpen, title = strings.qrScannerTitle, onDismiss = { scanLoginOpen = false }, heightFraction = null) {
            ScanSheetContent(onDone = { scanLoginOpen = false })
        }

        // "Moj QR" — the student's personal attendance QR (assistant scans it),
        // opened from the Attendance check-in tab.
        SheetOverlay(
            visible = myQrOpen,
            title = strings.myQrSheetTitle,
            subtitle = strings.myQrSheetSubtitle,
            onDismiss = { myQrOpen = false },
            heightFraction = null,  // wrap the compact QR content
        ) {
            MyQrSheetContent(displayName = displayName)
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
