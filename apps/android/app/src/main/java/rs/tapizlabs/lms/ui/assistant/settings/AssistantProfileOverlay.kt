package rs.tapizlabs.lms.ui.assistant.settings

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
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Password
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
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.AssistantProfile
import rs.tapizlabs.lms.data.model.UpdateAssistantProfileRequest
import rs.tapizlabs.lms.data.remote.AssistantApi
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDangerButton
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SettingsNavRow
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import javax.inject.Inject

data class AssistantAccountUiState(
    val loading: Boolean = true,
    val profile: AssistantProfile? = null,
    val error: String? = null,
    val editFirstName: String = "",
    val editLastName: String = "",
    val editEmail: String = "",
    val saving: Boolean = false,
    val saveError: String? = null,
    val message: String? = null,
)

/** Assistant account: load/save the profile (name + email) and logout. */
@HiltViewModel
class AssistantAccountViewModel @Inject constructor(
    private val api: AssistantApi,
    private val repo: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantAccountUiState())
    val state: StateFlow<AssistantAccountUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = apiCall { api.profile() }) {
                is Outcome.Success -> _state.update { it.seeded(r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    private fun AssistantAccountUiState.seeded(p: AssistantProfile) = copy(
        loading = false,
        profile = p,
        saveError = null,
        editFirstName = p.firstName.orEmpty(),
        editLastName = p.lastName.orEmpty(),
        editEmail = p.email.orEmpty(),
    )

    fun isDirty(): Boolean {
        val p = _state.value.profile ?: return false
        val s = _state.value
        return s.editFirstName != p.firstName.orEmpty() ||
            s.editLastName != p.lastName.orEmpty() ||
            s.editEmail != p.email.orEmpty()
    }

    fun setFirstName(v: String) = _state.update { it.copy(editFirstName = v, saveError = null) }
    fun setLastName(v: String) = _state.update { it.copy(editLastName = v, saveError = null) }
    fun setEmail(v: String) = _state.update { it.copy(editEmail = v, saveError = null) }
    fun resetEdits() = _state.value.profile?.let { p -> _state.update { it.seeded(p) } }
    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun save() {
        val s = _state.value
        _state.update { it.copy(saving = true, saveError = null) }
        viewModelScope.launch {
            val body = UpdateAssistantProfileRequest(s.editFirstName.trim(), s.editLastName.trim(), s.editEmail.trim())
            when (val r = apiCall { api.updateProfile(body) }) {
                is Outcome.Success -> {
                    _state.update {
                        it.copy(
                            saving = false,
                            message = CurrentStrings.value.assistantProfileSavedToast,
                            profile = it.profile?.copy(firstName = body.firstName, lastName = body.lastName, email = body.email),
                        )
                    }
                }
                is Outcome.Failure -> _state.update { it.copy(saving = false, saveError = r.message) }
            }
        }
    }

    /** Clears the session token (flips back to auth), then notifies. */
    fun logout(onDone: () -> Unit) {
        viewModelScope.launch {
            repo.logout()
            onDone()
        }
    }
}

/**
 * Assistant "Profil" sheet (dashboard avatar). Identity view (avatar + role, no
 * plan) with a menu: "Izmena podataka" (inline editable form — name + email via
 * `auth/assistant-profile`), "Promena lozinke", "2FA i nalog", and logout. Uses
 * the shared [SheetOverlay] (blurred backdrop). Going back from the edit form
 * returns to the identity view, not the dashboard.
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
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val toast = LocalToast.current
    var editing by rememberSaveable(visible) { mutableStateOf(false) }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    BackHandler(enabled = visible && editing) { editing = false }
    // Once a save succeeds, drop back to the identity view.
    LaunchedEffect(state.message) { if (state.message != null) editing = false }

    val name = state.profile?.displayName?.takeIf { it.isNotBlank() } ?: displayName
    val initials = name.split(" ")
        .mapNotNull { it.firstOrNull()?.uppercaseChar() }
        .take(2)
        .joinToString("")
        .ifBlank { "?" }

    SheetOverlay(
        visible = visible,
        title = if (editing) strings.profileEditDataTitle else strings.profileTitle,
        // Back arrow returns to the identity view from the edit form; otherwise
        // closes the sheet.
        onDismiss = { if (editing) editing = false else onDismiss() },
        heightFraction = null,
        icon = Icons.Outlined.Person,
    ) {
        Column(
            modifier = Modifier
                .weight(1f, fill = false)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .imePadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (editing) {
                EditForm(state, vm, strings)
            } else {
                // Identity header.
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
                Text(name, style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                state.profile?.email?.takeIf { it.isNotBlank() }?.let {
                    Spacer(Modifier.height(2.dp))
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, textAlign = TextAlign.Center)
                }
                Spacer(Modifier.height(2.dp))
                Text(strings.roleAssistant, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, textAlign = TextAlign.Center)

                Spacer(Modifier.height(22.dp))
                Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SettingsNavRow(Icons.Outlined.EditNote, strings.profileEditDataTitle, strings.assistantProfileNameSubtitle, onClick = { editing = true })
                    SettingsNavRow(Icons.Outlined.Password, strings.changePasswordTitle, strings.profileChangePasswordSubtitle, onClick = onChangePassword)
                    SettingsNavRow(Icons.Outlined.Lock, strings.profileSecurityTitle, strings.profileSecuritySubtitle, onClick = onOpenSecurity)
                }
                Spacer(Modifier.height(18.dp))
                GlassDangerButton(text = strings.actionLogout, onClick = { vm.logout(onLoggedOut) }, icon = Icons.AutoMirrored.Outlined.Logout)
            }
        }
    }
}

@Composable
private fun EditForm(state: AssistantAccountUiState, vm: AssistantAccountViewModel, strings: rs.tapizlabs.lms.ui.i18n.Strings) {
    if (state.loading || state.profile == null) {
        Spacer(Modifier.height(8.dp))
        SkeletonList(count = 2, modifier = Modifier.fillMaxWidth())
        return
    }
    val dirty = vm.isDirty()
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            LabeledField(strings.firstNameLabel) { GlassTextField(state.editFirstName, vm::setFirstName, strings.firstNameLabel, leadingIcon = Icons.Outlined.Person) }
            LabeledField(strings.lastNameLabel) { GlassTextField(state.editLastName, vm::setLastName, strings.lastNameLabel, leadingIcon = Icons.Outlined.Person) }
            LabeledField(strings.emailLabel) { GlassTextField(state.editEmail, vm::setEmail, strings.emailLabel, keyboardType = KeyboardType.Email, leadingIcon = Icons.Outlined.Email) }
            state.saveError?.let { ErrorBanner(it) }
            Spacer(Modifier.height(2.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                if (dirty) {
                    GlassGhostButton(text = strings.actionReset, onClick = vm::resetEdits, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
                }
                GlassButton(
                    text = strings.actionSaveChanges,
                    onClick = vm::save,
                    enabled = dirty,
                    loading = state.saving,
                    loadingText = strings.savingLabel,
                    icon = Icons.Outlined.Check,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

@Composable
private fun LabeledField(label: String, field: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
        field()
    }
}
