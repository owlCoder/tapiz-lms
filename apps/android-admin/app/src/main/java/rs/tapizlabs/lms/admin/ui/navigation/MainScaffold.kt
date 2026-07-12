package rs.tapizlabs.lms.admin.ui.navigation

import androidx.annotation.StringRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect
import dev.chrisbanes.haze.hazeSource
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.billing.BillingNavGraph
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.dashboard.DashboardScreen
import rs.tapizlabs.lms.admin.ui.licenses.LicensesPlansScreen
import rs.tapizlabs.lms.admin.ui.profile.ProfileScreen
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors

/**
 * Post-login shell: bottom nav ("Početna"/"Fakture"/"Licence"/"Postavke") + [NavHost].
 * Profile is no longer a bottom-nav tab — it's reached via the avatar button in the
 * top-right of [DashboardScreen]'s header, opening as an [AdminBottomSheet] (same
 * pattern as [ManagementHubScreen]'s sub-screens), matching `tapiz-boards/android`'s
 * "no dedicated profile tab" convention.
 */
private sealed class BottomTab(val route: String, @StringRes val labelRes: Int, val icon: ImageVector) {
    data object Home : BottomTab("home", R.string.navigation_tab_home, Icons.Filled.Home)
    data object Billing : BottomTab("billing", R.string.navigation_tab_billing, Icons.Filled.Receipt)
    data object Licenses : BottomTab("licenses", R.string.navigation_tab_licenses, Icons.Filled.Key)
    data object Management : BottomTab("management", R.string.navigation_tab_settings, Icons.Filled.Settings)
}

private val bottomTabs = listOf(BottomTab.Home, BottomTab.Billing, BottomTab.Licenses, BottomTab.Management)

/** Click without the default Material ripple — keeps the glass look clean. */
private fun Modifier.clickableNoRipple(onClick: () -> Unit): Modifier = composed {
    val interactionSource = remember { MutableInteractionSource() }
    clickable(interactionSource = interactionSource, indication = null, onClick = onClick)
}

@Composable
fun MainScaffold(onLoggedOut: () -> Unit = {}) {
    val navController = rememberNavController()
    val hazeState = remember { HazeState() }
    var profileSheetOpen by remember { mutableStateOf(false) }

    AdminGlowBackground {
        BlurredBackdrop(blurred = profileSheetOpen, modifier = Modifier.fillMaxSize()) {
            NavHost(
                navController = navController,
                startDestination = BottomTab.Home.route,
                modifier = Modifier.fillMaxSize().hazeSource(hazeState),
            ) {
                composable(BottomTab.Home.route) { DashboardScreen(onOpenProfile = { profileSheetOpen = true }) }
                BillingNavGraph(navController, route = BottomTab.Billing.route)
                composable(BottomTab.Licenses.route) { LicensesPlansScreen() }
                composable(BottomTab.Management.route) {
                    ManagementHubScreen()
                }
            }
        }

        AdminBottomSheet(visible = profileSheetOpen, onDismissRequest = { profileSheetOpen = false }) {
            ProfileScreen(onLoggedOut = onLoggedOut)
        }

        val backStackEntry by navController.currentBackStackEntryAsState()
        val currentDestination = backStackEntry?.destination

        GlassBottomBar(
            tabs = bottomTabs,
            isSelected = { tab -> currentDestination?.hierarchy?.any { it.route == tab.route } == true },
            onSelect = { tab ->
                navController.navigate(tab.route) {
                    popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                    launchSingleTop = true
                    restoreState = true
                }
            },
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(bottom = 12.dp),
        )
    }
}

/**
 * Floating pill tab bar in the Soft/iOS look shared with the LMS student app: a
 * flat translucent surface (no real-time blur — `haze`'s GPU blur silently falls
 * back to a near-opaque tint on devices/emulators without hardware blur support,
 * which read as a solid black bar instead of glass over the shared app
 * background) with a hairline edge and a soft drop shadow, floating above the
 * content instead of docking in a Scaffold's bottom slot. The active tab is a
 * hero-tinted pill that expands to reveal its label; inactive tabs are muted
 * icon-only.
 */
@Composable
private fun GlassBottomBar(
    tabs: List<BottomTab>,
    isSelected: (BottomTab) -> Boolean,
    onSelect: (BottomTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    val card = AppColors.card
    val border = AppColors.border
    // Near-opaque, not a light frosted tint — a bar you can see text scrolling
    // faintly through reads as "broken transparency" rather than deliberate glass.
    val barAlpha = if (AppColors.isDark) 0.94f else 0.96f
    val shape = RoundedCornerShape(20.dp)

    Box(
        modifier = modifier.fillMaxWidth().height(88.dp),
        contentAlignment = Alignment.BottomCenter,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 22.dp)
                .shadow(elevation = 14.dp, shape = shape, spotColor = Color.Black.copy(alpha = 0.35f), ambientColor = Color.Black.copy(alpha = 0.35f))
                .clip(shape)
                .background(card.copy(alpha = barAlpha))
                .border(1.dp, border, shape)
                .padding(horizontal = 6.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            tabs.forEach { tab ->
                val selected = isSelected(tab)
                val weight by animateFloatAsState(
                    targetValue = if (selected) 1.75f else 1f,
                    label = "tabWeight",
                )
                TabPill(tab = tab, selected = selected, onClick = { onSelect(tab) }, modifier = Modifier.weight(weight))
            }
        }
    }
}

@Composable
private fun TabPill(tab: BottomTab, selected: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(20.dp)
    val activeAlpha = if (AppColors.isDark) 0.22f else 0.14f
    val activeSurface = AppColors.hero.copy(alpha = activeAlpha)
    val bg by animateColorAsState(if (selected) activeSurface else Color.Transparent, label = "tabBg")
    val fg by animateColorAsState(if (selected) AppColors.hero else AppColors.textSecondary, label = "tabFg")

    Row(
        modifier = modifier
            .height(44.dp)
            .clip(shape)
            .background(bg)
            .then(if (selected) Modifier.border(1.dp, AppColors.hero.copy(alpha = 0.24f), shape) else Modifier)
            .clickableNoRipple(onClick)
            .padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        val label = stringResource(tab.labelRes)
        Icon(tab.icon, contentDescription = label, tint = fg, modifier = Modifier.size(23.dp))
        AnimatedVisibility(visible = selected, modifier = Modifier.align(Alignment.CenterVertically)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.width(8.dp))
                Text(label, color = fg, style = MaterialTheme.typography.labelLarge, maxLines = 1, softWrap = false)
            }
        }
    }
}
