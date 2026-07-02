package rs.tapizlabs.lms.admin.ui.navigation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.runBlocking
import rs.tapizlabs.lms.admin.data.local.TokenStore
import javax.inject.Inject

/**
 * Whether a session token is already on disk, seeded synchronously so
 * [RootNavigation]'s very first composition already picks the right
 * destination (no flash of the login screen for an already-authenticated
 * admin).
 */
@HiltViewModel
class RootViewModel @Inject constructor(
    tokenStore: TokenStore,
) : ViewModel() {

    val hasSession: StateFlow<Boolean> = tokenStore.token.map { !it.isNullOrBlank() }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = runBlocking { !tokenStore.current().isNullOrBlank() },
    )
}
