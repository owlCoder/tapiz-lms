package rs.tapizlabs.lms.admin.ui.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import rs.tapizlabs.lms.admin.ui.audit.AuditScreen
import rs.tapizlabs.lms.admin.ui.billing.BillingNavGraph
import rs.tapizlabs.lms.admin.ui.dashboard.DashboardScreen
import rs.tapizlabs.lms.admin.ui.institutions.InstitutionsScreen
import rs.tapizlabs.lms.admin.ui.licenses.LicensesPlansScreen
import rs.tapizlabs.lms.admin.ui.maintenance.MaintenanceScreen
import rs.tapizlabs.lms.admin.ui.news.NewsScreen
import rs.tapizlabs.lms.admin.ui.profile.ProfileScreen
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.users.UsersScreen

/** Post-login shell: bottom nav ("Početna"/"Fakture"/"Licence"/"Upravljanje"/"Profil") + [NavHost]. */
private sealed class BottomTab(val route: String, val label: String, val icon: ImageVector) {
    data object Home : BottomTab("home", "Početna", Icons.Filled.Home)
    data object Billing : BottomTab("billing", "Fakture", Icons.Filled.Receipt)
    data object Licenses : BottomTab("licenses", "Licence", Icons.Filled.Key)
    data object Management : BottomTab("management", "Upravljanje", Icons.Filled.Settings)
    data object Profile : BottomTab("profile", "Profil", Icons.Filled.AccountCircle)
}

private val bottomTabs = listOf(BottomTab.Home, BottomTab.Billing, BottomTab.Licenses, BottomTab.Management, BottomTab.Profile)

@Composable
fun MainScaffold(onLoggedOut: () -> Unit = {}) {
    val navController = rememberNavController()

    Scaffold(
        containerColor = AppColors.canvas,
        bottomBar = {
            val backStackEntry by navController.currentBackStackEntryAsState()
            val currentDestination = backStackEntry?.destination

            FlatBottomBar(
                tabs = bottomTabs,
                isSelected = { tab -> currentDestination?.hierarchy?.any { it.route == tab.route } == true },
                onSelect = { tab ->
                    navController.navigate(tab.route) {
                        popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                        launchSingleTop = true
                        restoreState = true
                    }
                },
            )
        },
    ) { padding ->
        Box(modifier = Modifier.fillMaxSize().padding(padding)) {
            NavHost(navController = navController, startDestination = BottomTab.Home.route) {
                composable(BottomTab.Home.route) { DashboardScreen() }
                BillingNavGraph(navController, route = BottomTab.Billing.route)
                composable(BottomTab.Licenses.route) { LicensesPlansScreen() }
                composable(BottomTab.Management.route) {
                    ManagementHubScreen(onNavigate = { navController.navigate(it) })
                }
                composable("institutions") { InstitutionsScreen(onExit = { navController.popBackStack() }) }
                composable("users") { UsersScreen() }
                composable("news") { NewsScreen() }
                composable("audit") { AuditScreen() }
                composable("maintenance") { MaintenanceScreen() }
                composable(BottomTab.Profile.route) { ProfileScreen(onLoggedOut = onLoggedOut) }
            }
        }
    }
}

/**
 * Flat, icon-first bottom bar matching the reference fintech design: a flush
 * dark bar (no floating card, no pill/indicator behind the selected item) with
 * icon + a small label under it, lime for the active tab and muted grey for
 * the rest. Deliberately not Material3 [androidx.compose.material3.NavigationBar]
 * — that renders a rounded indicator pill behind the selected icon, which the
 * reference design does not have.
 */
@Composable
private fun FlatBottomBar(
    tabs: List<BottomTab>,
    isSelected: (BottomTab) -> Boolean,
    onSelect: (BottomTab) -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(AppColors.card)
            .navigationBarsPadding()
            .padding(vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
    ) {
        tabs.forEach { tab ->
            val selected = isSelected(tab)
            val tint = if (selected) AppColors.hero else AppColors.textSecondary
            Column(
                modifier = Modifier
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = { onSelect(tab) },
                    )
                    .padding(horizontal = 12.dp, vertical = 2.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(tab.icon, contentDescription = tab.label, tint = tint, modifier = Modifier.size(24.dp))
                Spacer(Modifier.height(4.dp))
                Text(
                    tab.label,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
                    color = tint,
                )
            }
        }
    }
}
