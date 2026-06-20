package site.tapiz.student.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import site.tapiz.student.data.repository.AuthRepository
import javax.inject.Inject

sealed interface SessionState {
    data object Loading : SessionState
    data object LoggedOut : SessionState
    data class LoggedIn(val displayName: String) : SessionState
}

@HiltViewModel
class RootViewModel @Inject constructor(
    repo: AuthRepository,
) : ViewModel() {

    // The presence of a token decides which graph to show; the cached display
    // name (saved at login) gives an instant greeting before the profile loads.
    val session: StateFlow<SessionState> = combine(repo.token, repo.displayName) { token, name ->
        if (token.isNullOrBlank()) SessionState.LoggedOut
        else SessionState.LoggedIn(displayName = name ?: "Student")
    }.stateIn(viewModelScope, SharingStarted.Eagerly, SessionState.Loading)
}
