package rs.tapizlabs.lms.ui.gating

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.repository.Entitlements
import rs.tapizlabs.lms.data.repository.EntitlementsRepository
import javax.inject.Inject

/**
 * Loads the session's feature entitlements once and exposes them as state for
 * [ProvideEntitlements]. Starts from the starter default (locked) so the UI is
 * never gated open before resolution.
 */
@HiltViewModel
class EntitlementsViewModel @Inject constructor(
    private val repo: EntitlementsRepository,
) : ViewModel() {

    private val _entitlements = MutableStateFlow(Entitlements.STARTER)
    val entitlements: StateFlow<Entitlements> = _entitlements.asStateFlow()

    init {
        load()
    }

    private fun load() {
        viewModelScope.launch {
            val result = repo.entitlements()
            if (result is Outcome.Success) _entitlements.value = result.data
        }
    }

    /** Re-resolve entitlements (e.g. pull-to-refresh on the license card). */
    fun refresh() {
        viewModelScope.launch {
            val result = repo.refresh()
            if (result is Outcome.Success) _entitlements.value = result.data
        }
    }
}
