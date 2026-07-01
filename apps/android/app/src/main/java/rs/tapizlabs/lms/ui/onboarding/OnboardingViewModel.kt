package rs.tapizlabs.lms.ui.onboarding

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import rs.tapizlabs.lms.data.local.OnboardingStore
import javax.inject.Inject

@HiltViewModel
class OnboardingViewModel @Inject constructor(
    private val store: OnboardingStore,
) : ViewModel() {

    // Seed with the persisted choice read synchronously, so the first frame is
    // already correct (no flash of onboarding after it was already completed).
    val onboardingDone: StateFlow<Boolean> = store.onboardingDone.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = runBlocking { store.onboardingDoneBlocking() },
    )

    fun completeOnboarding(onDone: () -> Unit) {
        viewModelScope.launch {
            store.setDone()
            onDone()
        }
    }
}
