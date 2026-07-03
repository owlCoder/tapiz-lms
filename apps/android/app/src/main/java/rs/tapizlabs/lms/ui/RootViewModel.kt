package rs.tapizlabs.lms.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import rs.tapizlabs.lms.ui.navigation.UserRole
import javax.inject.Inject

sealed interface SessionState {
    data object Loading : SessionState
    data object LoggedOut : SessionState
    data class LoggedIn(val displayName: String, val role: UserRole) : SessionState
}

@HiltViewModel
class RootViewModel @Inject constructor(
    repo: AuthRepository,
) : ViewModel() {

    // The presence of a token decides which graph to show; the cached display
    // name + role (saved at login) drive the greeting and the role-aware graph
    // before the profile loads.
    val session: StateFlow<SessionState> = combine(repo.token, repo.displayName, repo.role) { token, name, role ->
        if (token.isNullOrBlank()) SessionState.LoggedOut
        else SessionState.LoggedIn(displayName = name ?: CurrentStrings.value.userFallbackName, role = UserRole.from(role))
    }.stateIn(viewModelScope, SharingStarted.Eagerly, SessionState.Loading)
}
