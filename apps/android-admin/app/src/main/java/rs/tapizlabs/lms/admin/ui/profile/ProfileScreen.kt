package rs.tapizlabs.lms.admin.ui.profile

import androidx.compose.animation.animateColorAsState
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
import androidx.compose.foundation.layout.offset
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
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Shield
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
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
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.SkeletonBox
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * Profile + settings, hosted as [AdminBottomSheet] content from the top-right avatar
 * button on [rs.tapizlabs.lms.admin.ui.dashboard.DashboardScreen] (no longer a bottom-nav
 * tab/full screen). No 2FA toggle here or anywhere else in this app — 2FA is always-on
 * and non-optional for super_admin (enforced server-side at login), not a user preference.
 */
@Composable
fun ProfileScreen(
    vm: ProfileViewModel = hiltViewModel(),
    onLoggedOut: () -> Unit = {},
) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val theme by vm.theme.collectAsStateWithLifecycle()
    var confirmLogoutVisible by remember { mutableStateOf(false) }

    LaunchedEffect(state.loggedOut) {
        if (state.loggedOut) onLoggedOut()
    }

    BlurredBackdrop(blurred = confirmLogoutVisible) {
        Column(modifier = Modifier.fillMaxWidth()) {
            if (state.isLoading) {
                SkeletonBox(modifier = Modifier.fillMaxWidth().height(176.dp), cornerRadius = 24.dp)
            } else {
                IdentityHeroCard(
                    firstName = state.firstName,
                    lastName = state.lastName,
                    email = state.email,
                    onLogoutClick = { confirmLogoutVisible = true },
                )
                if (state.error != null) {
                    Spacer(Modifier.height(Spacing.md))
                    Text(state.error.orEmpty(), color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }

            Spacer(Modifier.height(Spacing.xxl))
            SectionCard(title = stringResource(R.string.profile_appearance_title), icon = Icons.Filled.Palette) {
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                    ThemeChoiceChip(stringResource(R.string.profile_theme_system), Icons.Filled.Brightness6, ThemePref.System, theme, vm::setTheme, Modifier.weight(1f))
                    ThemeChoiceChip(stringResource(R.string.profile_theme_light), Icons.Filled.LightMode, ThemePref.Light, theme, vm::setTheme, Modifier.weight(1f))
                    ThemeChoiceChip(stringResource(R.string.profile_theme_dark), Icons.Filled.DarkMode, ThemePref.Dark, theme, vm::setTheme, Modifier.weight(1f))
                }
            }

            Spacer(Modifier.height(Spacing.lg))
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
 * Editorial identity card — a diagonal-gradient hero band (soft glow circles,
 * [AppColors.hero]/[AppColors.accentOnSurface] family) with a circular avatar
 * offset up over its edge, name/email centered below, and a role pill.
 * Adapted from `tapiz-boards`' `SettingsScreen.kt` `ProfileCard`/`AvatarCircle`
 * pattern (same "cutout ring" hero treatment), rebuilt on this app's own
 * [AppColors]/[Spacing] tokens rather than Boards' literal colors — this app
 * has no editable profile fields today, so no "Uredi profil" action.
 */
@Composable
private fun IdentityHeroCard(firstName: String?, lastName: String?, email: String?, onLogoutClick: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(24.dp)),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(84.dp)
                .background(
                    Brush.linearGradient(
                        listOf(
                            AppColors.hero.copy(alpha = 0.32f),
                            AppColors.accentOnSurface.copy(alpha = 0.22f),
                            AppColors.hero.copy(alpha = 0.14f),
                        ),
                    ),
                )
                .drawBehind {
                    drawCircle(
                        color = Color.White.copy(alpha = 0.10f),
                        radius = size.height * 0.9f,
                        center = Offset(size.width * 0.85f, -size.height * 0.3f),
                    )
                    drawCircle(
                        color = Color.White.copy(alpha = 0.06f),
                        radius = size.height * 0.6f,
                        center = Offset(size.width * 0.12f, size.height * 0.8f),
                    )
                },
        )

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = Spacing.xl)
                .offset(y = (-36).dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            val initials = listOfNotNull(firstName?.firstOrNull(), lastName?.firstOrNull())
                .joinToString("").ifEmpty { "SA" }.uppercase()
            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(CircleShape)
                    .background(AppColors.card)
                    .border(width = 3.dp, color = AppColors.card, shape = CircleShape)
                    .background(color = AppColors.hero.copy(alpha = 0.18f), shape = CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Text(initials, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = AppColors.accentOnSurface)
            }

            Spacer(Modifier.height(Spacing.sm))

            Text(
                listOfNotNull(firstName, lastName).joinToString(" ").ifEmpty { stringResource(R.string.profile_super_admin_fallback) },
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            if (!email.isNullOrBlank()) {
                Text(email, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, textAlign = TextAlign.Center)
            }
            Spacer(Modifier.height(Spacing.sm))
            RolePill()
            Spacer(Modifier.height(Spacing.lg))
            OutlinedButton(
                onClick = onLogoutClick,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(48.dp),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.danger),
                border = androidx.compose.foundation.BorderStroke(1.dp, AppColors.danger.copy(alpha = 0.4f)),
            ) {
                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(Spacing.sm))
                Text(stringResource(R.string.profile_logout_button), fontWeight = FontWeight.Bold)
            }
        }
    }
}

/** Role pill — "Super Admin" is hard-coded (no other role reaches this screen today); not wired to a real role source. */
@Composable
private fun RolePill() {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(AppColors.hero.copy(alpha = 0.12f))
            .padding(horizontal = Spacing.md, vertical = Spacing.xs),
    ) {
        Icon(Icons.Filled.Shield, contentDescription = null, tint = AppColors.accentOnSurface, modifier = Modifier.size(14.dp))
        Text(
            stringResource(R.string.profile_super_admin_fallback),
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.Bold,
            color = AppColors.accentOnSurface,
            modifier = Modifier.padding(start = Spacing.xs),
        )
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
        rs.tapizlabs.lms.admin.ui.theme.TapizLogo(size = 48.dp, tile = false)
        Text(stringResource(R.string.app_name), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
        Text(
            stringResource(R.string.profile_app_description),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            textAlign = TextAlign.Center,
        )
    }
}

@Composable
private fun BuildInfoCard() {
    val production = rs.tapizlabs.lms.admin.BuildConfig.API_BASE_URL.startsWith("https://api.tapiz.site")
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
