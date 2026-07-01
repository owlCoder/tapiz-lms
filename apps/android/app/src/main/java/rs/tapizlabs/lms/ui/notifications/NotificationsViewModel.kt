package rs.tapizlabs.lms.ui.notifications

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.Notification
import rs.tapizlabs.lms.data.repository.NotificationRepository
import javax.inject.Inject

data class NotificationsState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val items: List<Notification> = emptyList(),
    val error: String? = null,
    val page: Int = 1,
    val hasMore: Boolean = false,
    val loadingMore: Boolean = false,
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
        _state.update { it.copy(loading = true, error = null, items = emptyList(), page = 1, hasMore = false) }
        viewModelScope.launch {
            when (val r = repo.notifications(page = 1)) {
                is Outcome.Success -> _state.update {
                    it.copy(loading = false, items = r.data.items, page = r.data.page, hasMore = r.data.hasMore)
                }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.clearCache()
            when (val r = repo.notifications(page = 1)) {
                is Outcome.Success -> _state.update {
                    it.copy(refreshing = false, items = r.data.items, page = r.data.page, hasMore = r.data.hasMore)
                }
                is Outcome.Failure -> _state.update { it.copy(refreshing = false, error = r.message) }
            }
        }
    }

    fun loadMore() {
        val s = _state.value
        if (!s.hasMore || s.loadingMore) return
        val nextPage = s.page + 1
        _state.update { it.copy(loadingMore = true) }
        viewModelScope.launch {
            when (val r = repo.notifications(page = nextPage)) {
                is Outcome.Success -> _state.update {
                    it.copy(loadingMore = false, items = it.items + r.data.items, page = r.data.page, hasMore = r.data.hasMore)
                }
                is Outcome.Failure -> _state.update { it.copy(loadingMore = false, error = r.message) }
            }
        }
    }

    fun markRead(id: Int) {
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
