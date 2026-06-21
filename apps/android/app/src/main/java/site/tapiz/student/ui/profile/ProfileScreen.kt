package site.tapiz.student.ui.profile

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.background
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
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
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.StudentProfile
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.SkeletonList

@Composable
fun ProfileScreen(
    onLoggedOut: () -> Unit,
    onBack: () -> Unit,
    vm: ProfileViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(top = 52.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        AppTopBar(onBack = onBack, title = "Profil", modifier = Modifier.padding(bottom = 8.dp))
        when {
            state.loading -> {
                Spacer(Modifier.height(8.dp))
                SkeletonList(count = 2, modifier = Modifier.fillMaxWidth())
            }
            state.profile != null -> ProfileContent(state.profile!!) { vm.logout(onLoggedOut) }
            else -> {
                ErrorBanner(state.error ?: "Greška pri učitavanju profila.")
                Spacer(Modifier.height(16.dp))
                GlassGhostButton(text = "Odjavi se", onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
            }
        }
    }
}

@Composable
private fun ProfileContent(profile: StudentProfile, onLogout: () -> Unit) {
    val initials = profile.displayName.split(" ")
        .mapNotNull { it.firstOrNull()?.uppercaseChar() }
        .take(2)
        .joinToString("")

    Box(
        modifier = Modifier
            .size(96.dp)
            .clip(CircleShape)
            .background(AppColors.primary),
        contentAlignment = Alignment.Center,
    ) {
        Text(initials, style = MaterialTheme.typography.headlineSmall, color = Color.White, fontWeight = FontWeight.Bold)
    }
    Spacer(Modifier.height(14.dp))
    Text(profile.displayName, style = MaterialTheme.typography.headlineSmall, color = AppColors.textPrimary)
    profile.email?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary) }
    Spacer(Modifier.height(24.dp))

    // Account details (this endpoint returns email / name / group / created date).
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SectionTitle("Nalog")
            InfoRow("Ime", profile.firstName)
            InfoRow("Prezime", profile.lastName)
            InfoRow("Email", profile.email)
            InfoRow("Grupa", profile.grupa?.toString())
            InfoRow("Član od", profile.createdAt?.take(10))
        }
    }

    Spacer(Modifier.height(20.dp))
    GlassGhostButton(text = "Odjavi se", onClick = onLogout, icon = Icons.AutoMirrored.Outlined.Logout)
    Spacer(Modifier.height(24.dp))
}

@Composable
private fun SectionTitle(text: String) {
    Text(text, style = MaterialTheme.typography.labelLarge, color = AppColors.textMuted)
}

@Composable
private fun InfoRow(label: String, value: String?) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Text(
            label,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textMuted,
            modifier = Modifier.width(96.dp),
        )
        // Value takes the remaining width and wraps instead of being clipped.
        Text(
            value?.takeIf { it.isNotBlank() } ?: "—",
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textPrimary,
            textAlign = TextAlign.End,
            modifier = Modifier.weight(1f),
        )
    }
}
