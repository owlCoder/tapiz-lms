package site.tapiz.student.ui.notifications

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.repository.NotificationRepository
import javax.inject.Inject

/**
 * Just the unread-notification count for the top-bar bell badge. Shares the
 * [NotificationRepository] cache with the notifications screen, so marking items
 * read there clears the cache and a [refresh] here reflects it immediately.
 */
@HiltViewModel
class NotificationBadgeViewModel @Inject constructor(
    private val repo: NotificationRepository,
) : ViewModel() {

    private val _unread = MutableStateFlow(0)
    val unread: StateFlow<Int> = _unread.asStateFlow()

    init { refresh() }

    fun refresh() {
        viewModelScope.launch {
            (repo.unreadCount() as? Outcome.Success)?.let { _unread.value = it.data }
        }
    }
}
