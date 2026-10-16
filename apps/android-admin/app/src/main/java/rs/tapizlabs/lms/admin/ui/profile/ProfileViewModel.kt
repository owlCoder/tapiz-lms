package rs.tapizlabs.lms.admin.ui.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.local.ThemePref
import rs.tapizlabs.lms.admin.data.local.ThemeStore
import rs.tapizlabs.lms.admin.data.repository.ProfileRepository
import rs.tapizlabs.lms.admin.data.repository.SessionManager
import rs.tapizlabs.lms.admin.ui.theme.AdminSkin
import javax.inject.Inject

data class ProfileUiState(
    val isLoading: Boolean = true,
    val email: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val error: String? = null,
    val loggedOut: Boolean = false,
)

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val repo: ProfileRepository,
    private val sessionManager: SessionManager,
    private val themeStore: ThemeStore,
) : ViewModel() {

    private val _uiState = MutableStateFlow(ProfileUiState())
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    val theme: StateFlow<ThemePref> = themeStore.theme
        .stateIn(viewModelScope, SharingStarted.Eagerly, themeStore.themeBlocking())

    val skin: StateFlow<AdminSkin> = themeStore.skin
        .stateIn(viewModelScope, SharingStarted.Eagerly, themeStore.skinBlocking())

    init {
        viewModelScope.launch {
            when (val result = repo.getProfile()) {
                is Outcome.Success -> _uiState.update {
                    it.copy(isLoading = false, email = result.data.email, firstName = result.data.firstName, lastName = result.data.lastName)
                }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun setTheme(pref: ThemePref) {
        viewModelScope.launch { themeStore.set(pref) }
    }

    fun setSkin(skin: AdminSkin) {
        viewModelScope.launch { themeStore.setSkin(skin) }
    }

    fun logout() {
        viewModelScope.launch {
            sessionManager.signOut()
            _uiState.update { it.copy(loggedOut = true) }
        }
    }
}
