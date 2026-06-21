package site.tapiz.student.ui.notifications

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.Notification
import site.tapiz.student.data.repository.NotificationRepository
import javax.inject.Inject

data class NotificationsState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val items: List<Notification> = emptyList(),
    val error: String? = null,
) {
    val unread: Int get() = items.count { !it.isRead }
}

@HiltViewModel
class NotificationsViewModel @Inject constructor(
    private val repo: NotificationRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(NotificationsState())
    val state: StateFlow<NotificationsState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { repo.clearCache(); fetch() }
    }

    private suspend fun fetch() {
        when (val r = repo.notifications()) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, items = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
    }

    fun markRead(id: Int) {
        // Optimistic: flip locally, then persist; reload on failure to resync.
        _state.update { s -> s.copy(items = s.items.map { if (it.id == id) it.copy(isRead = true) else it }) }
        viewModelScope.launch {
            if (repo.markRead(id) is Outcome.Failure) load()
        }
    }

    fun markAllRead() {
        if (_state.value.items.none { !it.isRead }) return
        _state.update { s -> s.copy(items = s.items.map { it.copy(isRead = true) }) }
        viewModelScope.launch {
            if (repo.markAllRead() is Outcome.Failure) load()
        }
    }
}
