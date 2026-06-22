package rs.tapizlms.app.ui.assistant.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import rs.tapizlms.app.data.repository.AuthRepository
import rs.tapizlms.app.ui.components.GlassDangerButton
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SettingsNavRow
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.gating.LocalEntitlements
import rs.tapizlms.app.ui.theme.AppColors
import javax.inject.Inject

/** Minimal account ViewModel — only what the assistant profile sheet needs: logout. */
@HiltViewModel
class AssistantAccountViewModel @Inject constructor(
    private val repo: AuthRepository,
) : ViewModel() {
    /** Clears the session token (flips the app back to the auth graph), then notifies. */
    fun logout(onDone: () -> Unit) {
        viewModelScope.launch {
            repo.logout()
            onDone()
        }
    }
}

/**
 * Assistant identity sheet, opened from the dashboard avatar — the assistant twin
 * of the student [rs.tapizlms.app.ui.profile.ProfileOverlay]. Shows the identity
 * header, a plan line, account shortcuts (password / 2FA), and a working logout.
 * Reuses the canonical [SheetOverlay] chrome so it matches the student exactly.
 */
@Composable
fun AssistantProfileOverlay(
    visible: Boolean,
    displayName: String,
    onDismiss: () -> Unit,
    onChangePassword: () -> Unit,
    onOpenSecurity: () -> Unit,
    onLoggedOut: () -> Unit,
    vm: AssistantAccountViewModel = hiltViewModel(),
) {
    val entitlements = LocalEntitlements.current
    val initials = displayName.split(" ")
        .mapNotNull { it.firstOrNull()?.uppercaseChar() }
        .take(2)
        .joinToString("")
        .ifBlank { "?" }

    SheetOverlay(visible = visible, title = "Nalog", onDismiss = onDismiss, heightFraction = null) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Identity header — same avatar treatment as the student profile.
            Box(
                modifier = Modifier.size(92.dp).clip(CircleShape).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    modifier = Modifier.size(78.dp).clip(CircleShape).background(AppColors.primary),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(initials, style = MaterialTheme.typography.headlineSmall, color = Color.White, fontWeight = FontWeight.Bold)
                }
            }
            Spacer(Modifier.height(12.dp))
            Text(
                displayName,
                style = MaterialTheme.typography.titleLarge,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(2.dp))
            Text(
                "Asistent · plan ${entitlements.plan.replaceFirstChar { it.uppercase() }}",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )

            Spacer(Modifier.height(20.dp))
            SectionHeader("Licenca", Icons.Outlined.WorkspacePremium, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(10.dp))
            LicenseCard(entitlements)

            Spacer(Modifier.height(18.dp))
            SectionHeader("Sigurnost", Icons.Outlined.Lock, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(10.dp))
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                SettingsNavRow(
                    icon = Icons.Outlined.Password,
                    title = "Promena lozinke",
                    subtitle = "Ažuriraj lozinku naloga",
                    onClick = { onDismiss(); onChangePassword() },
                )
                SettingsNavRow(
                    icon = Icons.Outlined.Lock,
                    title = "2FA i nalog",
                    subtitle = "Dvofaktorska zaštita i deaktivacija",
                    onClick = { onDismiss(); onOpenSecurity() },
                )
            }

            Spacer(Modifier.height(18.dp))
            GlassDangerButton(
                text = "Odjavi se",
                onClick = { vm.logout(onLoggedOut) },
                icon = Icons.AutoMirrored.Outlined.Logout,
            )
        }
    }
}
