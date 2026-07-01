package rs.tapizlabs.lms.ui.i18n

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.data.local.LanguageStore
import javax.inject.Inject

@HiltViewModel
class LanguageViewModel @Inject constructor(
    private val store: LanguageStore,
) : ViewModel() {

    // Seed with the persisted choice read synchronously, so the first frame is
    // already the correct language.
    val language: StateFlow<AppLanguage> =
        store.language.stateIn(viewModelScope, SharingStarted.Eagerly, store.languageBlocking())

    fun setLanguage(language: AppLanguage) {
        viewModelScope.launch { store.set(language) }
    }
}
