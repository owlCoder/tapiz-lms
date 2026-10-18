package rs.tapizlabs.lms.ui.profile

import rs.tapizlabs.lms.ui.theme.AppColors
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDangerButton
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.SettingsNavRow
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings

/**
 * Profile as a bottom-sheet overlay sharing the canonical [SheetOverlay] chrome
 * (blurred backdrop). It's an identity sheet — avatar + email + role (no plan) —
 * with a small menu: "Izmena podataka" (opens the editable form), "Promena
 * lozinke" and "2FA i nalog" (both open their own overlays in the host so they
 * inherit the blur), and logout. The editable form is an inner toggle so the
 * default view stays a clean identity card.
 */
@Composable
fun ProfileOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    onChangePassword: () -> Unit,
    onOpenSecurity: () -> Unit,
    onLoggedOut: () -> Unit,
    vm: ProfileViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
    val state by vm.state.collectAsStateWithLifecycle()
    val role by vm.role.collectAsStateWithLifecycle(initialValue = null)
    val toast = LocalToast.current
    var editing by rememberSaveable(visible) { mutableStateOf(false) }
    LaunchedEffect(state.message) {
        state.message?.let { toast.success(it); vm.consumeMessage() }
    }
    // System back closes the edit form first, then the sheet.
    BackHandler(enabled = visible && editing) { editing = false }

    SheetOverlay(visible = visible, title = if (editing) strings.profileEditTitle else strings.profileTitle, onDismiss = { if (editing) editing = false else onDismiss() }, heightFraction = null, icon = Icons.Outlined.Person) {
        Column(
            modifier = Modifier
                .weight(1f, fill = false)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .imePadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            when {
                state.loading -> {
                    Spacer(Modifier.height(8.dp))
                    SkeletonList(count = 2, modifier = Modifier.fillMaxWidth())
                }
                editing && state.profile != null -> ProfileEditForm(state, vm, onDone = { editing = false })
                state.profile != null -> ProfileIdentity(
                    state = state,
                    role = role,
                    onEdit = { editing = true },
                    onChangePassword = onChangePassword,
                    onOpenSecurity = onOpenSecurity,
                    onLoggedOut = { vm.logout(onLoggedOut) },
                )
                else -> {
                    ErrorBanner(state.error ?: strings.profileLoadErrorFallback)
                    Spacer(Modifier.height(16.dp))
                    GlassDangerButton(text = strings.actionLogout, onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
                }
            }
        }
    }
}

/** The default profile view: identity header + account menu (no plan shown). */
@Composable
private fun ProfileIdentity(
    state: ProfileUiState,
    role: String?,
    onEdit: () -> Unit,
    onChangePassword: () -> Unit,
    onOpenSecurity: () -> Unit,
    onLoggedOut: () -> Unit,
) {
    val strings = LocalStrings.current
    val profile = state.profile!!
    val initials = profile.displayName.split(" ")
        .mapNotNull { it.firstOrNull()?.uppercaseChar() }
        .take(2)
        .joinToString("")
        .ifBlank { "?" }

    Box(
        modifier = Modifier.size(92.dp).clip(CircleShape).background(AppColors.accentSoft),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier.size(78.dp).clip(CircleShape).background(AppColors.primary),
            contentAlignment = Alignment.Center,
        ) {
            Text(initials, style = MaterialTheme.typography.headlineSmall, color = AppColors.onPrimary, fontWeight = FontWeight.Bold)
        }
    }
    Spacer(Modifier.height(12.dp))
    Text(profile.displayName, style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
    profile.email?.let {
        Spacer(Modifier.height(2.dp))
        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, textAlign = TextAlign.Center)
    }
    roleLabel(role, strings)?.let {
        Spacer(Modifier.height(2.dp))
        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, textAlign = TextAlign.Center)
    }

    Spacer(Modifier.height(22.dp))
    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SettingsNavRow(icon = Icons.Outlined.EditNote, title = strings.profileEditDataTitle, subtitle = strings.profileEditDataSubtitle, onClick = onEdit)
        SettingsNavRow(icon = Icons.Outlined.Password, title = strings.changePasswordTitle, subtitle = strings.profileChangePasswordSubtitle, onClick = onChangePassword)
        SettingsNavRow(icon = Icons.Outlined.Lock, title = strings.profileSecurityTitle, subtitle = strings.profileSecuritySubtitle, onClick = onOpenSecurity)
    }
    Spacer(Modifier.height(18.dp))
    GlassDangerButton(text = strings.actionLogout, onClick = onLoggedOut, icon = Icons.AutoMirrored.Outlined.Logout)
}

private fun roleLabel(role: String?, strings: Strings): String? = when (role?.lowercase()) {
    "student" -> strings.roleStudent
    "assistant" -> strings.roleAssistant
    null -> null
    else -> role.replaceFirstChar { it.uppercase() }
}

/** The editable account form, shown when "Izmena podataka" is tapped. */
@Composable
private fun ProfileEditForm(state: ProfileUiState, vm: ProfileViewModel, onDone: () -> Unit) {
    val strings = LocalStrings.current
    val dirty = vm.isDirty(state)
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            SectionTitle(strings.profileAccountSectionTitle)
            LabeledField(strings.firstNameLabel) {
                GlassTextField(state.editFirstName, vm::setEditFirstName, strings.firstNameLabel, leadingIcon = Icons.Outlined.Person)
            }
            LabeledField(strings.lastNameLabel) {
                GlassTextField(state.editLastName, vm::setEditLastName, strings.lastNameLabel, leadingIcon = Icons.Outlined.Person)
            }
            // Grupa is a student-only field; assistants don't have one, so only show
            // it when the loaded profile actually carries a group.
            if (state.profile?.grupa != null) {
                LabeledField(strings.profileGroupLabel) {
                    GlassTextField(state.editGrupa, vm::setEditGrupa, strings.profileGroupLabel, keyboardType = KeyboardType.Number, leadingIcon = Icons.Outlined.Group)
                }
            }
            state.saveError?.let { ErrorBanner(it) }
            Spacer(Modifier.height(2.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                // Reset is only meaningful once the form has unsaved changes.
                if (dirty) {
                    GlassGhostButton(text = strings.actionReset, onClick = vm::resetEdits, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                }
                GlassButton(
                    text = strings.actionSaveChanges,
                    onClick = vm::saveProfile,
                    enabled = dirty,
                    loading = state.saving,
                    loadingText = strings.savingLabel,
                    icon = Icons.Outlined.Check,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
    // Return to the identity view once edits are saved (form no longer dirty
    // after a successful save and the success toast fired).
    LaunchedEffect(state.message) { if (state.message != null) onDone() }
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
