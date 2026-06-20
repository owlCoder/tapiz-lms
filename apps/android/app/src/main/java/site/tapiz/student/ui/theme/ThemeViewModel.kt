package site.tapiz.student.ui.theme

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import site.tapiz.student.data.local.ThemePref
import site.tapiz.student.data.local.ThemeStore
import javax.inject.Inject

@HiltViewModel
class ThemeViewModel @Inject constructor(
    private val store: ThemeStore,
) : ViewModel() {

    val theme: StateFlow<ThemePref> =
        store.theme.stateIn(viewModelScope, SharingStarted.Eagerly, ThemePref.System)

    fun setTheme(pref: ThemePref) {
        viewModelScope.launch { store.set(pref) }
    }
}
