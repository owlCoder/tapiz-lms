package rs.tapizlabs.lms.ui.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.StudentProfile
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class ProfileUiState(
    val loading: Boolean = true,
    val profile: StudentProfile? = null,
    val error: String? = null,
    // The form is always editable; these hold the current field values.
    val saving: Boolean = false,
    val editFirstName: String = "",
    val editLastName: String = "",
    val editGrupa: String = "",
    val saveError: String? = null,
    val message: String? = null,
)

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val repo: AuthRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(ProfileUiState())
    val state: StateFlow<ProfileUiState> = _state.asStateFlow()

    /** The session role ("student"/"assistant") shown under the identity header. */
    val role: kotlinx.coroutines.flow.Flow<String?> = repo.role

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.profile()) {
                is Outcome.Success -> _state.update { it.seeded(r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    /** Bypass the cache (pull-to-refresh / explicit refresh). */
    fun refresh() {
        viewModelScope.launch {
            when (val r = repo.refreshProfile()) {
                is Outcome.Success -> _state.update { it.seeded(r.data) }
                is Outcome.Failure -> _state.update { it.copy(error = r.message) }
            }
        }
    }

    /**
     * The form is always editable (no separate view/edit toggle), so every load
     * seeds the editable fields from the freshly fetched profile.
     */
    private fun ProfileUiState.seeded(p: StudentProfile) = copy(
        loading = false,
        profile = p,
        saveError = null,
        editFirstName = p.firstName.orEmpty(),
        editLastName = p.lastName.orEmpty(),
        editGrupa = p.grupa?.toString().orEmpty(),
    )

    /** Discard local edits, restoring the fields to the loaded profile. */
    fun resetEdits() {
        val p = _state.value.profile ?: return
        _state.update { it.seeded(p) }
    }

    /** True when the form differs from the saved profile (enables "Sačuvaj"). */
    fun isDirty(s: ProfileUiState): Boolean {
        val p = s.profile ?: return false
        return s.editFirstName != p.firstName.orEmpty() ||
            s.editLastName != p.lastName.orEmpty() ||
            s.editGrupa != p.grupa?.toString().orEmpty()
    }

    fun setEditFirstName(v: String) = _state.update { it.copy(editFirstName = v, saveError = null) }
    fun setEditLastName(v: String) = _state.update { it.copy(editLastName = v, saveError = null) }
    fun setEditGrupa(v: String) = _state.update { it.copy(editGrupa = v.filter(Char::isDigit), saveError = null) }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun saveProfile() {
        val s = _state.value
        if (s.editFirstName.isBlank() || s.editLastName.isBlank()) {
            _state.update { it.copy(saveError = CurrentStrings.value.profileNameRequiredError) }
            return
        }
        _state.update { it.copy(saving = true, saveError = null) }
        viewModelScope.launch {
            val grupa = s.editGrupa.trim().toIntOrNull()
            when (val r = repo.updateProfile(s.editFirstName, s.editLastName, grupa)) {
                is Outcome.Success -> {
                    _state.update { it.copy(saving = false, message = CurrentStrings.value.profileUpdatedToast) }
                    load()
                }
                is Outcome.Failure -> _state.update { it.copy(saving = false, saveError = r.message) }
            }
        }
    }

    fun logout(onDone: () -> Unit) {
        viewModelScope.launch {
            repo.logout()
            onDone()
        }
    }
}
