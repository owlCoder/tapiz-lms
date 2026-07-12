package rs.tapizlabs.lms.admin.ui.navigation

import androidx.annotation.StringRes
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Article
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.History
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.audit.AuditScreen
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.institutions.InstitutionsScreen
import rs.tapizlabs.lms.admin.ui.maintenance.MaintenanceScreen
import rs.tapizlabs.lms.admin.ui.news.NewsScreen
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.ScreenHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlabs.lms.admin.ui.users.UsersScreen

private data class HubItem(
    @StringRes val labelRes: Int,
    @StringRes val subtitleRes: Int,
    val icon: ImageVector,
    val route: String,
)

// All chips share the same hero tint — a per-item accent colour read as
// arbitrary rather than meaningful, so every entry now uses one consistent
// treatment (icon shape is what differentiates the domains).
private val hubItems = listOf(
    HubItem(R.string.navigation_hub_institutions_label, R.string.navigation_hub_institutions_subtitle, Icons.Filled.AccountBalance, "institutions"),
    HubItem(R.string.navigation_hub_users_label, R.string.navigation_hub_users_subtitle, Icons.Filled.Group, "users"),
    HubItem(R.string.news_title, R.string.navigation_hub_news_subtitle, Icons.AutoMirrored.Filled.Article, "news"),
    HubItem(R.string.navigation_hub_audit_label, R.string.navigation_hub_audit_subtitle, Icons.Filled.History, "audit"),
    HubItem(R.string.maintenance_title, R.string.maintenance_subtitle, Icons.Filled.Build, "maintenance"),
)

/** Hub landing screen for the "Postavke" bottom-nav tab — lists the remaining admin domains. */
@Composable
fun ManagementHubScreen() {
    var openSheet by rememberSaveable { mutableStateOf<String?>(null) }
    var childOverlayOpen by remember { mutableStateOf(false) }

    // Reset whenever the hosted sub-screen changes (or closes) so a stale
    // dimmed state from the previous sub-screen can't leak into the next one.
    LaunchedEffect(openSheet) { childOverlayOpen = false }

    BlurredBackdrop(blurred = openSheet != null) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = Spacing.xxl),
            verticalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            item {
                ScreenHeader(stringResource(R.string.navigation_tab_settings), subtitle = stringResource(R.string.navigation_hub_subtitle))
                Spacer(Modifier.height(Spacing.md))
            }
            items(hubItems, key = { it.route }) { hubItem ->
                HubCard(hubItem, onClick = { openSheet = hubItem.route })
            }
            item { Spacer(Modifier.height(NavBarClearance)) }
        }
    }

    // scrollable = false: each hosted screen below owns a LazyColumn (or fillMaxSize root)
    // sized against a bounded parent. Nesting that inside the shell's own default
    // verticalScroll Column would be a same-direction nested-scroll violation (crash at
    // layout: "vertically scrollable component was measured with an infinity maximum
    // height"). See the scrollable param doc on AdminBottomSheet for the full rationale.
    // Hold the last non-null route so the sheet's slide-out exit still shows its
    // content instead of collapsing to an empty shell the moment openSheet clears.
    var lastRoute by remember { mutableStateOf<String?>(null) }
    if (openSheet != null && openSheet != lastRoute) lastRoute = openSheet

    AdminBottomSheet(
        visible = openSheet != null,
        onDismissRequest = { openSheet = null },
        scrollable = false,
        dimmed = childOverlayOpen,
    ) {
        AnimatedContent(
            targetState = openSheet ?: lastRoute,
            transitionSpec = {
                (fadeIn(tween(220, delayMillis = 60)) + slideInHorizontally(tween(220, delayMillis = 60)) { it / 10 }) togetherWith
                    fadeOut(tween(90))
            },
            label = "hubSheetContent",
        ) { route ->
            when (route) {
                "institutions" -> InstitutionsScreen(onExit = { openSheet = null }, onOverlayVisibleChange = { childOverlayOpen = it })
                "users" -> UsersScreen(onBack = { openSheet = null }, onOverlayVisibleChange = { childOverlayOpen = it })
                "news" -> NewsScreen(onBack = { openSheet = null }, onOverlayVisibleChange = { childOverlayOpen = it })
                "audit" -> AuditScreen(onBack = { openSheet = null }, onOverlayVisibleChange = { childOverlayOpen = it })
                "maintenance" -> MaintenanceScreen(onBack = { openSheet = null }, onOverlayVisibleChange = { childOverlayOpen = it })
            }
        }
    }
}

@Composable
private fun HubCard(item: HubItem, onClick: () -> Unit) {
    // Default ripple reads as too faint against the near-black card in dark mode,
    // so layer in an explicit pressed-state tint (same hero accent used for the
    // active bottom-nav pill) alongside the ripple instead of relying on it alone.
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val pressAlpha = if (AppColors.isDark) 0.10f else 0.06f
    val surface by animateColorAsState(if (pressed) AppColors.hero.copy(alpha = pressAlpha) else AppColors.card, label = "hubCardSurface")
    val borderColor by animateColorAsState(if (pressed) AppColors.hero.copy(alpha = 0.4f) else AppColors.border, label = "hubCardBorder")

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(surface)
            .border(1.dp, borderColor, RoundedCornerShape(20.dp))
            .clickable(interactionSource = interactionSource, indication = androidx.compose.foundation.LocalIndication.current, onClick = onClick)
            .padding(Spacing.lg),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(AppColors.hero),
            contentAlignment = Alignment.Center,
        ) {
            Icon(item.icon, contentDescription = null, tint = AppColors.onHero, modifier = Modifier.size(22.dp))
        }
        Column(modifier = Modifier.padding(start = Spacing.lg).weight(1f)) {
            Text(stringResource(item.labelRes), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.xs))
            Text(stringResource(item.subtitleRes), style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AppColors.textSecondary)
    }
}
