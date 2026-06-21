package site.tapiz.student.ui.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.StudentProfile
import site.tapiz.student.data.repository.AuthRepository
import javax.inject.Inject

data class ProfileUiState(
    val loading: Boolean = true,
    val profile: StudentProfile? = null,
    val error: String? = null,
    // Inline edit.
    val editing: Boolean = false,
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

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            when (val r = repo.profile()) {
                is Outcome.Success -> _state.update { it.copy(loading = false, profile = r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    /** Bypass the cache (pull-to-refresh / explicit refresh). */
    fun refresh() {
        viewModelScope.launch {
            when (val r = repo.refreshProfile()) {
                is Outcome.Success -> _state.update { it.copy(loading = false, profile = r.data) }
                is Outcome.Failure -> _state.update { it.copy(error = r.message) }
            }
        }
    }

    fun startEdit() {
        val p = _state.value.profile ?: return
        _state.update {
            it.copy(
                editing = true,
                saveError = null,
                editFirstName = p.firstName.orEmpty(),
                editLastName = p.lastName.orEmpty(),
                editGrupa = p.grupa?.toString().orEmpty(),
            )
        }
    }

    fun cancelEdit() = _state.update { it.copy(editing = false, saveError = null) }

    fun setEditFirstName(v: String) = _state.update { it.copy(editFirstName = v, saveError = null) }
    fun setEditLastName(v: String) = _state.update { it.copy(editLastName = v, saveError = null) }
    fun setEditGrupa(v: String) = _state.update { it.copy(editGrupa = v.filter(Char::isDigit), saveError = null) }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun saveProfile() {
        val s = _state.value
        if (s.editFirstName.isBlank() || s.editLastName.isBlank()) {
            _state.update { it.copy(saveError = "Ime i prezime su obavezni.") }
            return
        }
        _state.update { it.copy(saving = true, saveError = null) }
        viewModelScope.launch {
            val grupa = s.editGrupa.trim().toIntOrNull()
            when (val r = repo.updateProfile(s.editFirstName, s.editLastName, grupa)) {
                is Outcome.Success -> {
                    _state.update { it.copy(saving = false, editing = false, message = "Profil ažuriran") }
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
