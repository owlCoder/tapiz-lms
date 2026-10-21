package rs.tapizlabs.lms.admin.ui.profile

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Brightness6
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.data.local.ThemePref
import rs.tapizlabs.lms.admin.ui.components.AdminConfirmDialog
import rs.tapizlabs.lms.admin.ui.components.AdminSegmentedOption
import rs.tapizlabs.lms.admin.ui.components.AdminSegmentedPicker
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.SkeletonBox
import rs.tapizlabs.lms.admin.ui.theme.AdminSkin
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlabs.lms.admin.ui.theme.swatchFor

/**
 * Profile + settings, hosted as [AdminBottomSheet] content from the top-right avatar
 * button on [rs.tapizlabs.lms.admin.ui.dashboard.DashboardScreen] (no longer a bottom-nav
 * tab/full screen). No 2FA toggle here or anywhere else in this app — 2FA is always-on
 * and non-optional for super_admin (enforced server-side at login), not a user preference.
 */
private enum class ProfileTab { APPEARANCE, INFO }

@Composable
fun ProfileScreen(
    vm: ProfileViewModel = hiltViewModel(),
    onLoggedOut: () -> Unit = {},
) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val theme by vm.theme.collectAsStateWithLifecycle()
    val skin by vm.skin.collectAsStateWithLifecycle()
    var confirmLogoutVisible by remember { mutableStateOf(false) }
    var tab by remember { mutableStateOf(ProfileTab.APPEARANCE) }

    LaunchedEffect(state.loggedOut) {
        if (state.loggedOut) onLoggedOut()
    }

    BlurredBackdrop(blurred = confirmLogoutVisible) {
        Column(modifier = Modifier.fillMaxWidth()) {
            if (state.isLoading) {
                SkeletonBox(modifier = Modifier.fillMaxWidth().height(72.dp), cornerRadius = 20.dp)
            } else {
                CompactIdentityRow(
                    firstName = state.firstName,
                    lastName = state.lastName,
                    email = state.email,
                    onLogoutClick = { confirmLogoutVisible = true },
                )
                if (state.error != null) {
                    Spacer(Modifier.height(Spacing.sm))
                    Text(state.error.orEmpty(), color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }

            Spacer(Modifier.height(Spacing.lg))
            AdminSegmentedPicker(
                options = listOf(
                    AdminSegmentedOption(ProfileTab.APPEARANCE, stringResource(R.string.profile_tab_appearance), Icons.Filled.Palette),
                    AdminSegmentedOption(ProfileTab.INFO, stringResource(R.string.profile_tab_info), Icons.Outlined.Info),
                ),
                selected = tab,
                onSelect = { tab = it },
            )
            Spacer(Modifier.height(Spacing.lg))

            AnimatedContent(
                targetState = tab,
                transitionSpec = {
                    val direction = if (targetState.ordinal > initialState.ordinal) 1 else -1
                    (fadeIn(tween(220)) + slideInHorizontally(tween(220)) { direction * it / 6 })
                        .togetherWith(fadeOut(tween(150)) + slideOutHorizontally(tween(150)) { -direction * it / 6 })
                },
                label = "profileTab",
            ) { targetTab ->
                Column {
                    when (targetTab) {
                        ProfileTab.APPEARANCE -> {
                            SectionCard(title = stringResource(R.string.profile_appearance_title), icon = Icons.Filled.Palette) {
                                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                                    ThemeChoiceChip(stringResource(R.string.profile_theme_system), Icons.Filled.Brightness6, ThemePref.System, theme, vm::setTheme, Modifier.weight(1f))
                                    ThemeChoiceChip(stringResource(R.string.profile_theme_light), Icons.Filled.LightMode, ThemePref.Light, theme, vm::setTheme, Modifier.weight(1f))
                                    ThemeChoiceChip(stringResource(R.string.profile_theme_dark), Icons.Filled.DarkMode, ThemePref.Dark, theme, vm::setTheme, Modifier.weight(1f))
                                }
                                Spacer(Modifier.height(Spacing.lg))
                                Text(
                                    stringResource(R.string.profile_appearance_skin_title),
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = AppColors.textSecondary,
                                )
                                Spacer(Modifier.height(Spacing.sm))
                                SkinPickerGrid(selected = skin, onSelect = vm::setSkin)
                            }
                        }
                        ProfileTab.INFO -> {
                            IdentityCard()
                            Spacer(Modifier.height(Spacing.md))
                            BuildInfoCard()
                            Spacer(Modifier.height(Spacing.sm))
                            Text(
                                stringResource(R.string.profile_copyright, java.time.Year.now().value),
                                style = MaterialTheme.typography.labelSmall,
                                color = AppColors.textSecondary,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }
            }
            Spacer(Modifier.height(Spacing.lg))
        }
    }

    AdminConfirmDialog(visible = confirmLogoutVisible, onDismissRequest = { confirmLogoutVisible = false }) {
        LogoutConfirmSheet(
            onConfirm = {
                confirmLogoutVisible = false
                vm.logout()
            },
            onCancel = { confirmLogoutVisible = false },
        )
    }
}

/**
 * Small circular avatar button for the top-right corner of [DashboardScreen]'s header —
 * the entry point into [ProfileScreen] now that Profile is no longer a bottom-nav tab.
 * Renders initials from [firstName]/[lastName] the same way [IdentityHeroCard] does.
 */
@Composable
fun ProfileAvatarButton(firstName: String?, lastName: String?, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val initials = listOfNotNull(firstName?.firstOrNull(), lastName?.firstOrNull())
        .joinToString("").ifEmpty { "SA" }.uppercase()
    Box(
        modifier = modifier
            .size(40.dp)
            .clip(CircleShape)
            .background(AppColors.hero.copy(alpha = 0.18f))
            .border(1.dp, AppColors.border, CircleShape)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(initials, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = AppColors.accentOnSurface)
    }
}

/**
 * Compact identity row — avatar, name/email + role pill inline, and a small
 * icon-only logout button. Replaces the previous full-width gradient hero
 * banner (offset avatar over a diagonal glow band) with a single dense row so
 * the sheet gets to its tabs/content without a tall, mostly-decorative header.
 */
@Composable
private fun CompactIdentityRow(firstName: String?, lastName: String?, email: String?, onLogoutClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(18.dp))
            .padding(Spacing.md),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val initials = listOfNotNull(firstName?.firstOrNull(), lastName?.firstOrNull())
            .joinToString("").ifEmpty { "SA" }.uppercase()
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(AppColors.hero.copy(alpha = 0.18f)),
            contentAlignment = Alignment.Center,
        ) {
            Text(initials, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = AppColors.accentOnSurface)
        }

        Spacer(Modifier.width(Spacing.sm))

        Column(modifier = Modifier.weight(1f)) {
            Text(
                listOfNotNull(firstName, lastName).joinToString(" ").ifEmpty { stringResource(R.string.profile_super_admin_fallback) },
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                maxLines = 1,
            )
            Text(
                email?.takeIf { it.isNotBlank() } ?: stringResource(R.string.profile_super_admin_fallback),
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textSecondary,
                maxLines = 1,
            )
        }

        Spacer(Modifier.width(Spacing.sm))

        Box(
            modifier = Modifier
                .size(40.dp)
                .clip(CircleShape)
                .background(AppColors.danger.copy(alpha = 0.12f))
                .clickable(onClick = onLogoutClick),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = stringResource(R.string.profile_logout_button), tint = AppColors.danger, modifier = Modifier.size(18.dp))
        }
    }
}

/** Titled group card — icon-chip header + content, the app's shared section-card treatment (see DashboardScreen). */
@Composable
private fun SectionCard(title: String, icon: ImageVector, content: @Composable () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .padding(Spacing.lg),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(28.dp)
                    .clip(RoundedCornerShape(9.dp))
                    .background(AppColors.hero.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = AppColors.hero, modifier = Modifier.size(16.dp))
            }
            Text(
                title,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                modifier = Modifier.padding(start = Spacing.sm),
            )
        }
        Spacer(Modifier.height(Spacing.md))
        content()
    }
}

/** Sheet content for the logout confirmation — a deliberate stop before ending a super_admin session. */
@Composable
private fun LogoutConfirmSheet(onConfirm: () -> Unit, onCancel: () -> Unit) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .size(48.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(AppColors.danger.copy(alpha = 0.14f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = AppColors.danger, modifier = Modifier.size(22.dp))
        }
        Spacer(Modifier.height(Spacing.lg))
        Text(stringResource(R.string.profile_logout_confirm_title), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
        Spacer(Modifier.height(Spacing.xs))
        Text(
            stringResource(R.string.profile_logout_confirm_message),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )
        Spacer(Modifier.height(Spacing.xxl))
        Button(
            onClick = onConfirm,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().height(54.dp),
            colors = ButtonDefaults.buttonColors(containerColor = AppColors.danger, contentColor = Color.White),
        ) {
            Text(stringResource(R.string.profile_logout_confirm_button), fontWeight = FontWeight.Bold)
        }
        Spacer(Modifier.height(Spacing.sm))
        OutlinedButton(
            onClick = onCancel,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().height(54.dp),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.textPrimary),
            border = androidx.compose.foundation.BorderStroke(1.dp, AppColors.border),
        ) {
            Text(stringResource(R.string.common_cancel), fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun ThemeChoiceChip(
    label: String,
    icon: ImageVector,
    value: ThemePref,
    current: ThemePref,
    onSelect: (ThemePref) -> Unit,
    modifier: Modifier = Modifier,
) {
    val selected = current == value
    val contentColor by animateColorAsState(if (selected) AppColors.onHero else AppColors.textSecondary, label = "themeChipFg")
    val bg by animateColorAsState(if (selected) AppColors.hero else AppColors.cardAlt, label = "themeChipBg")
    val border by animateColorAsState(if (selected) AppColors.hero else AppColors.border, label = "themeChipBorder")
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(bg)
            .border(1.dp, border, RoundedCornerShape(14.dp))
            .clickable { onSelect(value) }
            .padding(vertical = Spacing.md),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, tint = contentColor, modifier = Modifier.size(16.dp))
        Spacer(Modifier.width(Spacing.xs))
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.SemiBold,
            color = contentColor,
        )
    }
}

/**
 * Skin picker — a 2-column grid of labeled [SkinTile]s, one per [AdminSkin],
 * each previewing the skin's surface + accent/signal in the current light/dark
 * mode. Ported 1:1 from `tapiz-cloud-status` `SkinPickerCard` (the ecosystem's
 * validated pattern), which mirrors the web `@tapizlabs/ui` AppearanceSection
 * skin chooser. The active skin gets an accent ring + accent name + check.
 */
@Composable
private fun SkinPickerGrid(selected: AdminSkin, onSelect: (AdminSkin) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        AdminSkin.entries.chunked(2).forEach { pair ->
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                pair.forEach { skin ->
                    SkinTile(
                        skin = skin,
                        selected = skin == selected,
                        onSelect = { onSelect(skin) },
                        modifier = Modifier.weight(1f),
                    )
                }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

/**
 * One labeled skin row — a surface square holding two *vertical* accent/signal
 * pills, the skin name, and a check when active. Ported 1:1 from the web
 * AppearanceSection `SkinTile` (pills are `h-3 w-1.5 rounded-full`), via
 * `tapiz-cloud-status`.
 */
@Composable
private fun SkinTile(skin: AdminSkin, selected: Boolean, onSelect: () -> Unit, modifier: Modifier = Modifier) {
    val colors = AppColors
    val swatch = swatchFor(skin, colors.isDark)
    val ring by animateColorAsState(if (selected) colors.hero else colors.border, label = "skinRing")
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .border(if (selected) 2.dp else 1.dp, ring, RoundedCornerShape(12.dp))
            .background(if (selected) colors.hero.copy(alpha = if (colors.isDark) 0.12f else 0.10f) else colors.cardAlt)
            .clickable(onClick = onSelect)
            .padding(Spacing.md),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        // Surface square with two vertical color pills (accent + signal).
        Box(
            modifier = Modifier
                .size(36.dp)
                .clip(RoundedCornerShape(8.dp))
                .border(1.dp, colors.border, RoundedCornerShape(8.dp))
                .background(swatch.surface),
            contentAlignment = Alignment.Center,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                Box(Modifier.size(width = 6.dp, height = 12.dp).clip(RoundedCornerShape(50)).background(swatch.accent))
                Box(Modifier.size(width = 6.dp, height = 12.dp).clip(RoundedCornerShape(50)).background(swatch.signal))
            }
        }
        Spacer(Modifier.width(Spacing.sm))
        Text(
            stringResource(skinLabelRes(skin)),
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) colors.accentOnSurface else colors.textPrimary,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            modifier = Modifier.weight(1f),
        )
        if (selected) {
            Spacer(Modifier.width(Spacing.xs))
            Icon(Icons.Filled.Check, contentDescription = null, tint = colors.accentOnSurface, modifier = Modifier.size(16.dp))
        }
    }
}

private fun skinLabelRes(skin: AdminSkin): Int = when (skin) {
    AdminSkin.Default -> R.string.skin_default
    AdminSkin.Ocean -> R.string.skin_ocean
    AdminSkin.Forest -> R.string.skin_forest
    AdminSkin.Rose -> R.string.skin_rose
    AdminSkin.Graphite -> R.string.skin_graphite
    AdminSkin.Sand -> R.string.skin_sand
    AdminSkin.Crimson -> R.string.skin_crimson
    AdminSkin.Aurora -> R.string.skin_aurora
}

/** App identity card — mirrors Boards' `AboutScreen.IdentityCard` (own bordered card, no duplicated version pill since [BuildInfoCard] already states the version). */
@Composable
private fun IdentityCard() {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .padding(Spacing.xxl),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(Spacing.sm),
    ) {
        rs.tapizlabs.lms.admin.ui.theme.TapizLogo(size = 48.dp, tile = false, glyphColor = AppColors.textPrimary)
        Text(stringResource(R.string.app_name), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
        Text(
            stringResource(R.string.profile_app_description),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            textAlign = TextAlign.Center,
        )
        Text(
            "v${rs.tapizlabs.lms.admin.BuildConfig.VERSION_NAME}",
            style = MaterialTheme.typography.labelMedium,
            color = AppColors.hero,
            fontWeight = FontWeight.Bold,
            modifier = Modifier
                .clip(RoundedCornerShape(4.dp))
                .background(AppColors.hero.copy(alpha = 0.14f))
                .padding(horizontal = 12.dp, vertical = 6.dp),
        )
    }
}

@Composable
private fun BuildInfoCard() {
    val production = rs.tapizlabs.lms.admin.BuildConfig.API_BASE_URL.startsWith("https://tapiz-api-prod.vercel.app")
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .padding(Spacing.lg),
    ) {
        InfoLine(
            stringResource(R.string.profile_version_label),
            stringResource(
                R.string.profile_version_value,
                rs.tapizlabs.lms.admin.BuildConfig.VERSION_NAME,
                rs.tapizlabs.lms.admin.BuildConfig.VERSION_CODE.toString(),
            ),
        )
        InfoLine(
            stringResource(R.string.profile_environment_label),
            if (production) stringResource(R.string.profile_environment_production) else stringResource(R.string.profile_environment_development),
        )
        InfoLine(stringResource(R.string.profile_platform_label), stringResource(R.string.profile_platform_value))
        InfoLine(stringResource(R.string.profile_author_label), stringResource(R.string.profile_author_value), last = true)
    }
}

@Composable
private fun InfoLine(label: String, value: String, last: Boolean = false) {
    Column {
        Row(
            modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
            Text(value, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
        }
        if (!last) {
            Box(Modifier.fillMaxWidth().height(1.dp).background(AppColors.border))
        }
    }
}
