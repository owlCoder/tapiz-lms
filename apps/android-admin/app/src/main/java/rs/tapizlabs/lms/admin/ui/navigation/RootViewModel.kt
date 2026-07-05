package rs.tapizlabs.lms.admin.ui.navigation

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
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.local.OnboardingStore
import rs.tapizlabs.lms.admin.data.local.TokenStore
import rs.tapizlabs.lms.admin.data.repository.BillingRepository
import rs.tapizlabs.lms.admin.data.repository.PrimedAnalyticsHolder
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
 * Tapiz Boards/LMS/Pulse cold-start pattern instead of resolving synchronously. For an
 * already-logged-in session, additionally primes the Dashboard's first fetch (billing
 * analytics) into [PrimedAnalyticsHolder] before emitting [SessionState.LoggedIn], so the
 * loading screen covers the whole "nothing to show yet" window instead of handing off to
 * [MainScaffold]/DashboardScreen's own skeleton. A failed priming fetch still proceeds to
 * LoggedIn — DashboardViewModel's own `load()` retries and surfaces its normal error state;
 * priming is a UX smoothing step, never a hard gate on network success.
 */
@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class RootViewModel @Inject constructor(
    private val onboardingStore: OnboardingStore,
    private val tokenStore: TokenStore,
    private val billingRepository: BillingRepository,
    private val primedAnalytics: PrimedAnalyticsHolder,
) : ViewModel() {

    val session: StateFlow<SessionState> = combine(
        onboardingStore.onboardingDone,
        tokenStore.token,
    ) { done, token ->
        when {
            !done -> SessionState.Onboarding
            token.isNullOrBlank() -> SessionState.LoggedOut
            else -> null // logged in, but priming happens in flatMapLatest below
        }
    }.flatMapLatest { resolved ->
        if (resolved != null) {
            flow { emit(resolved) }
        } else {
            flow {
                when (val outcome = billingRepository.getAnalytics()) {
                    is Outcome.Success -> primedAnalytics.set(outcome.data)
                    is Outcome.Failure -> Unit
                }
                emit(SessionState.LoggedIn)
            }
        }
    }.stateIn(viewModelScope, SharingStarted.Eagerly, SessionState.Loading)
}
