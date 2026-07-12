package rs.tapizlabs.lms.ui.theme

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.data.local.ThemeStore
import javax.inject.Inject

@HiltViewModel
class ThemeViewModel @Inject constructor(
    private val store: ThemeStore,
) : ViewModel() {

    // Seed with the persisted choice read synchronously, so the first frame is
    // already the correct theme (no system-theme flash on launch).
    val theme: StateFlow<ThemePref> =
        store.theme.stateIn(viewModelScope, SharingStarted.Eagerly, store.themeBlocking())

    val skin: StateFlow<TapizSkin> =
        store.skin.stateIn(viewModelScope, SharingStarted.Eagerly, store.skinBlocking())

    fun setTheme(pref: ThemePref) {
        viewModelScope.launch { store.set(pref) }
    }

    fun setSkin(skin: TapizSkin) {
        viewModelScope.launch { store.setSkin(skin) }
    }
}
