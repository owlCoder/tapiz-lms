package rs.tapizlabs.lms.admin.ui.navigation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.data.local.OnboardingStore
import rs.tapizlabs.lms.admin.data.local.TokenStore
import javax.inject.Inject

sealed class SessionState {
    data object Loading : SessionState()
    data object Onboarding : SessionState()
    data object LoggedOut : SessionState()
    data object LoggedIn : SessionState()
}

/**
 * Resolves onboarding + session state off the main thread (no `runBlocking` seed) so
 * [RootNavigation] can show [rs.tapizlabs.lms.admin.ui.components.SessionLoadingScreen]
 * during the brief async gap before the first real destination is known — matching the
 * Tapiz Boards/LMS/Pulse cold-start pattern instead of resolving synchronously.
 */
@HiltViewModel
class RootViewModel @Inject constructor(
    private val onboardingStore: OnboardingStore,
    private val tokenStore: TokenStore,
) : ViewModel() {

    private val _session = MutableStateFlow<SessionState>(SessionState.Loading)
    val session: StateFlow<SessionState> = _session.asStateFlow()

    init {
        viewModelScope.launch {
            combine(onboardingStore.onboardingDone, tokenStore.token) { done, token ->
                when {
                    !done -> SessionState.Onboarding
                    token.isNullOrBlank() -> SessionState.LoggedOut
                    else -> SessionState.LoggedIn
                }
            }.collect { state -> _session.value = state }
        }
    }
}
