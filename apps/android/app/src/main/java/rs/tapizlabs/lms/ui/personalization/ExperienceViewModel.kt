package rs.tapizlabs.lms.ui.personalization

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.data.local.ExperiencePreferences
import rs.tapizlabs.lms.data.local.ExperienceStore
import javax.inject.Inject

@HiltViewModel
class ExperienceViewModel @Inject constructor(private val store: ExperienceStore) : ViewModel() {
    val state = store.preferences.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), ExperiencePreferences())
    fun setCompact(value: Boolean) { viewModelScope.launch { store.setCompact(value) } }
    fun setHighContrast(value: Boolean) { viewModelScope.launch { store.setHighContrast(value) } }
    fun togglePin(id: String, assistant: Boolean) { viewModelScope.launch { store.togglePin(id, assistant) } }
    fun setSection(assistant: Boolean, insights: Boolean, visible: Boolean) { viewModelScope.launch { store.setSection(assistant, insights, visible) } }
    fun resetDashboard(assistant: Boolean) { viewModelScope.launch { store.resetDashboard(assistant) } }
}
