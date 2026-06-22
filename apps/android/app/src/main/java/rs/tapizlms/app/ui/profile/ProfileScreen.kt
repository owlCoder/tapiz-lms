package rs.tapizlms.app.ui.profile

import rs.tapizlms.app.ui.theme.AppColors
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassDangerButton
import rs.tapizlms.app.ui.components.GlassGhostButton
import rs.tapizlms.app.ui.components.GlassTextField
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.SkeletonList

/**
 * Profile as a bottom-sheet overlay sharing the canonical [SheetOverlay] chrome
 * (back arrow + title, wrap-to-content height, blurred backdrop) — the same
 * pattern as "Promena lozinke". The account form is always editable; the student
 * just edits a field and taps "Sačuvaj promene".
 */
@Composable
fun ProfileOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    onLoggedOut: () -> Unit,
    vm: ProfileViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    LaunchedEffect(state.message) {
        state.message?.let { toast.success(it); vm.consumeMessage() }
    }

    SheetOverlay(visible = visible, title = "Profil", onDismiss = onDismiss, heightFraction = null) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .imePadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            when {
                state.loading -> {
                    Spacer(Modifier.height(8.dp))
                    SkeletonList(count = 2, modifier = Modifier.fillMaxWidth())
                }
                state.profile != null -> ProfileContent(state, vm, onLoggedOut)
                else -> {
                    ErrorBanner(state.error ?: "Greška pri učitavanju profila.")
                    Spacer(Modifier.height(16.dp))
                    GlassDangerButton(text = "Odjavi se", onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
                }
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

    // Avatar with a soft accent ring + tinted halo, so the identity block reads
    // as a deliberate header rather than a bare circle.
    Box(
        modifier = Modifier
            .size(92.dp)
            .clip(CircleShape)
            .background(AppColors.accentSoft),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .size(78.dp)
                .clip(CircleShape)
                .background(AppColors.primary),
            contentAlignment = Alignment.Center,
        ) {
            Text(initials, style = MaterialTheme.typography.headlineSmall, color = Color.White, fontWeight = FontWeight.Bold)
        }
    }
    Spacer(Modifier.height(12.dp))
    Text(
        profile.displayName,
        style = MaterialTheme.typography.titleLarge,
        color = AppColors.textPrimary,
        fontWeight = FontWeight.Bold,
        textAlign = TextAlign.Center,
    )
    // Email lives here (under the name) so we don't repeat it as a field below.
    profile.email?.let {
        Spacer(Modifier.height(2.dp))
        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, textAlign = TextAlign.Center)
    }
    Spacer(Modifier.height(20.dp))

    // Account details — always editable (no separate view/edit toggle), so the
    // student lands straight on the form and just hits "Sačuvaj" to persist.
    val dirty = vm.isDirty(state)
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            SectionTitle("Nalog")
            LabeledField("Ime") {
                GlassTextField(state.editFirstName, vm::setEditFirstName, "Ime")
            }
            LabeledField("Prezime") {
                GlassTextField(state.editLastName, vm::setEditLastName, "Prezime")
            }
            // Grupa is a student-only field; assistants don't have one, so only show
            // it when the loaded profile actually carries a group.
            if (state.profile?.grupa != null) {
                LabeledField("Grupa") {
                    GlassTextField(state.editGrupa, vm::setEditGrupa, "Grupa", keyboardType = KeyboardType.Number)
                }
            }
            state.saveError?.let { ErrorBanner(it) }
            Spacer(Modifier.height(2.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                // Reset is only meaningful once the form has unsaved changes.
                if (dirty) {
                    GlassGhostButton(text = "Poništi", onClick = vm::resetEdits, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                }
                GlassButton(
                    text = "Sačuvaj promene",
                    onClick = vm::saveProfile,
                    enabled = dirty,
                    loading = state.saving,
                    loadingText = "Čuvanje…",
                    icon = Icons.Outlined.Check,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }

    Spacer(Modifier.height(16.dp))
    GlassDangerButton(text = "Odjavi se", onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
}

@Composable
private fun SectionTitle(text: String) {
    Text(text, style = MaterialTheme.typography.labelLarge, color = AppColors.textMuted)
}

/** A small muted label stacked above its input. */
@Composable
private fun LabeledField(label: String, field: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
        field()
    }
}
