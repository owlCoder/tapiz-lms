package rs.tapizlabs.lms.ui.news

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.NewsPost
import rs.tapizlabs.lms.data.repository.NewsRepository
import javax.inject.Inject

data class NewsState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val items: List<NewsPost> = emptyList(),
    val error: String? = null,
)

@HiltViewModel
class NewsViewModel @Inject constructor(
    private val repo: NewsRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(NewsState())
    val state: StateFlow<NewsState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null, items = emptyList()) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { repo.clearCache(); fetch() }
    }

    private suspend fun fetch() {
        when (val r = repo.news()) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, items = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
    }
}
