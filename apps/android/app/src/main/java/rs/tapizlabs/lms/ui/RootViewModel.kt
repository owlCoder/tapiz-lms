package rs.tapizlabs.lms.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.data.repository.StudentRepository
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
    authRepo: AuthRepository,
    private val studentRepo: StudentRepository,
    private val assistantSubjectsRepo: AssistantSubjectsRepository,
) : ViewModel() {

    // The presence of a token decides which graph to show; the cached display
    // name + role (saved at login) drive the greeting and the role-aware graph
    // before the profile loads. For a logged-in session we additionally prime the
    // dashboard's first fetch here (into the same TtlCache HomeViewModel /
    // AssistantSubjectsViewModel read from) and stay in Loading until it settles,
    // so the cold-start brand animation covers the whole "nothing to show yet"
    // window and MainScaffold only ever mounts with warm data — no second,
    // screen-level skeleton flash, no overlap with the bottom nav bar.
    @OptIn(ExperimentalCoroutinesApi::class) // flatMapLatest below
    val session: StateFlow<SessionState> = combine(authRepo.token, authRepo.displayName, authRepo.role) { token, name, role ->
        if (token.isNullOrBlank()) null
        else SessionState.LoggedIn(displayName = name ?: CurrentStrings.value.userFallbackName, role = UserRole.from(role))
    }.flatMapLatest { loggedIn ->
        if (loggedIn == null) {
            flow { emit(SessionState.LoggedOut) }
        } else {
            flow {
                when (loggedIn.role) {
                    UserRole.Student -> studentRepo.enrolledSubjects()
                    UserRole.Assistant -> assistantSubjectsRepo.subjects(archived = false)
                }
                emit(loggedIn)
            }
        }
    }.stateIn(viewModelScope, SharingStarted.Eagerly, SessionState.Loading)
}
