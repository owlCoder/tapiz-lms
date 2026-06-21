package site.tapiz.student.ui.profile

import android.widget.Toast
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.components.SkeletonList

@Composable
fun ProfileScreen(
    onLoggedOut: () -> Unit,
    onBack: () -> Unit,
    vm: ProfileViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    LaunchedEffect(state.message) {
        state.message?.let { Toast.makeText(context, it, Toast.LENGTH_SHORT).show(); vm.consumeMessage() }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .imePadding()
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
            state.profile != null -> ProfileContent(state, vm, onLoggedOut)
            else -> {
                ErrorBanner(state.error ?: "Greška pri učitavanju profila.")
                Spacer(Modifier.height(16.dp))
                GlassGhostButton(text = "Odjavi se", onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
            }
        }
    }
}

@Composable
private fun ProfileContent(state: ProfileUiState, vm: ProfileViewModel, onLoggedOut: () -> Unit) {
    val profile = state.profile!!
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
            Row(verticalAlignment = Alignment.CenterVertically) {
                SectionTitle("Nalog")
                Spacer(Modifier.weight(1f))
                if (!state.editing) {
                    Row(
                        modifier = Modifier.clickableNoRipple(vm::startEdit),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Outlined.Edit, contentDescription = "Izmeni", tint = AppColors.primary, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Izmeni", style = MaterialTheme.typography.labelLarge, color = AppColors.primary, fontWeight = FontWeight.SemiBold)
                    }
                }
            }

            if (state.editing) {
                GlassTextField(state.editFirstName, vm::setEditFirstName, "Ime")
                GlassTextField(state.editLastName, vm::setEditLastName, "Prezime")
                GlassTextField(state.editGrupa, vm::setEditGrupa, "Grupa", keyboardType = KeyboardType.Number)
                InfoRow("Email", profile.email)  // email not editable here
                state.saveError?.let { ErrorBanner(it) }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    GlassGhostButton(text = "Otkaži", onClick = vm::cancelEdit, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                    GlassButton(text = "Sačuvaj", onClick = vm::saveProfile, loading = state.saving, loadingText = "Čuvanje…", icon = Icons.Outlined.Check, modifier = Modifier.weight(1f))
                }
            } else {
                InfoRow("Ime", profile.firstName)
                InfoRow("Prezime", profile.lastName)
                InfoRow("Email", profile.email)
                InfoRow("Grupa", profile.grupa?.toString())
                InfoRow("Član od", profile.createdAt?.take(10))
            }
        }
    }

    Spacer(Modifier.height(20.dp))
    GlassGhostButton(text = "Odjavi se", onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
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
