package rs.tapizlabs.lms.admin.ui.profile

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
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.data.local.ThemePref
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * Profile + settings. No 2FA toggle here or anywhere else in this app — 2FA
 * is always-on and non-optional for super_admin (enforced server-side at
 * login), not a user preference.
 */
@Composable
fun ProfileScreen(vm: ProfileViewModel = hiltViewModel(), onLoggedOut: () -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val theme by vm.theme.collectAsStateWithLifecycle()

    LaunchedEffect(state.loggedOut) {
        if (state.loggedOut) onLoggedOut()
    }

    AdminGlowBackground {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = Spacing.xxl),
        ) {
            Spacer(Modifier.height(Spacing.xxl))
            Text("Profil", style = MaterialTheme.typography.displayMedium, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.xl))

            if (state.isLoading) {
                Box(Modifier.fillMaxWidth().padding(Spacing.xxxl), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = AppColors.hero)
                }
            } else {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(AppColors.card)
                        .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
                        .padding(Spacing.xl),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    val initials = listOfNotNull(state.firstName?.firstOrNull(), state.lastName?.firstOrNull())
                        .joinToString("").ifEmpty { "SA" }.uppercase()
                    Box(
                        modifier = Modifier.size(56.dp).clip(CircleShape).background(AppColors.hero),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(initials, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = AppColors.onHero)
                    }
                    Spacer(Modifier.size(Spacing.lg))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            listOfNotNull(state.firstName, state.lastName).joinToString(" ").ifEmpty { "Super Admin" },
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = AppColors.textPrimary,
                        )
                        Text(state.email.orEmpty(), style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    }
                }

                if (state.error != null) {
                    Spacer(Modifier.height(Spacing.md))
                    Text(state.error.orEmpty(), color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }

            Spacer(Modifier.height(Spacing.xxl))
            Text("Izgled", style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                ThemeChoiceChip("Sistem", ThemePref.System, theme, vm::setTheme, Modifier.weight(1f))
                ThemeChoiceChip("Svetlo", ThemePref.Light, theme, vm::setTheme, Modifier.weight(1f))
                ThemeChoiceChip("Tamno", ThemePref.Dark, theme, vm::setTheme, Modifier.weight(1f))
            }

            Spacer(Modifier.height(Spacing.xxxl))
            Button(
                onClick = vm::logout,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(54.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = AppColors.danger.copy(alpha = 0.16f),
                    contentColor = AppColors.danger,
                ),
            ) {
                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(Spacing.sm))
                Text("Odjava", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(Spacing.xxl))
        }
    }
}

@Composable
private fun ThemeChoiceChip(
    label: String,
    value: ThemePref,
    current: ThemePref,
    onSelect: (ThemePref) -> Unit,
    modifier: Modifier = Modifier,
) {
    val selected = current == value
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(if (selected) AppColors.hero else AppColors.cardAlt)
            .border(1.dp, if (selected) AppColors.hero else AppColors.border, RoundedCornerShape(14.dp))
            .clickable { onSelect(value) }
            .padding(vertical = Spacing.md),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.SemiBold,
            color = if (selected) AppColors.onHero else AppColors.textSecondary,
        )
    }
}
