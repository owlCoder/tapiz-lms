package rs.tapizlabs.lms.admin.ui.onboarding

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import rs.tapizlabs.lms.admin.data.local.AppLanguage
import rs.tapizlabs.lms.admin.data.local.LocaleStore
import rs.tapizlabs.lms.admin.data.local.OnboardingStore
import javax.inject.Inject

@HiltViewModel
class OnboardingViewModel @Inject constructor(
    private val store: OnboardingStore,
    private val localeStore: LocaleStore,
) : ViewModel() {

    // Seed with the persisted choice read synchronously, so the first frame is
    // already correct (no flash of onboarding after it was already completed).
    val onboardingDone: StateFlow<Boolean> = store.onboardingDone.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = runBlocking { store.onboardingDoneBlocking() },
    )

    // Current in-app language, seeded synchronously so the toggle shows the
    // right selection on the first frame.
    val language: StateFlow<AppLanguage> = localeStore.language.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = runBlocking { localeStore.languageBlocking() },
    )

    /**
     * Persists the language choice and recreates the activity so all string
     * resources reload in the new locale. [onApplied] should call
     * `Activity.recreate()`.
     */
    fun setLanguage(language: AppLanguage, onApplied: () -> Unit) {
        if (this.language.value == language) return
        viewModelScope.launch {
            localeStore.set(language)
            onApplied()
        }
    }

    fun completeOnboarding(onDone: () -> Unit) {
        viewModelScope.launch {
            store.setDone()
            onDone()
        }
    }
}
