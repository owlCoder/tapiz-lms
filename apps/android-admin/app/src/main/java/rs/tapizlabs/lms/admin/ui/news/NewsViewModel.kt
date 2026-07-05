package rs.tapizlabs.lms.admin.ui.news

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.NewsRepository
import rs.tapizlms.sdk.generated.models.NewsCreateRequest
import rs.tapizlms.sdk.generated.models.NewsListPublic200ResponseInner
import rs.tapizlms.sdk.generated.models.NewsUpdateRequest
import javax.inject.Inject

data class NewsUiState(
    val isLoading: Boolean = false,
    val refreshing: Boolean = false,
    val items: List<NewsListPublic200ResponseInner> = emptyList(),
    val error: String? = null,
    val editing: NewsListPublic200ResponseInner? = null,
    val showCreate: Boolean = false,
    val saveInProgress: Boolean = false,
    val saveError: String? = null,
    val pendingDelete: NewsListPublic200ResponseInner? = null,
)

@HiltViewModel
class NewsViewModel @Inject constructor(
    private val repo: NewsRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(NewsUiState())
    val uiState: StateFlow<NewsUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    /** Pull-to-refresh — keeps the existing list visible, shows only the spinner. */
    fun refresh() {
        _uiState.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        when (val result = repo.listAll()) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, items = result.data.sortedByDescending { n -> n.createdAt }) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-populated list. */
    private fun reloadQuietly() {
        if (_uiState.value.items.isEmpty()) load() else refresh()
    }

    fun startCreate() = _uiState.update { it.copy(showCreate = true, editing = null, saveError = null) }
    fun startEdit(item: NewsListPublic200ResponseInner) = _uiState.update { it.copy(editing = item, showCreate = false, saveError = null) }
    fun dismissForm() = _uiState.update { it.copy(showCreate = false, editing = null, saveError = null) }
    fun requestDelete(item: NewsListPublic200ResponseInner?) = _uiState.update { it.copy(pendingDelete = item) }

    fun create(title: String, summary: String, contentMarkdown: String, published: Boolean) {
        _uiState.update { it.copy(saveInProgress = true, saveError = null) }
        viewModelScope.launch {
            val body = NewsCreateRequest(title = title, summary = summary, contentMarkdown = contentMarkdown, type = NewsCreateRequest.Type.news, published = published)
            when (val result = repo.create(body)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(saveInProgress = false, showCreate = false) }
                    reloadQuietly()
                }
                is Outcome.Failure -> _uiState.update { it.copy(saveInProgress = false, saveError = result.message) }
            }
        }
    }

    fun update(id: Int, title: String, summary: String, contentMarkdown: String, published: Boolean) {
        _uiState.update { it.copy(saveInProgress = true, saveError = null) }
        viewModelScope.launch {
            val body = NewsUpdateRequest(title = title, summary = summary, contentMarkdown = contentMarkdown, published = published)
            when (val result = repo.update(id, body)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(saveInProgress = false, editing = null) }
                    reloadQuietly()
                }
                is Outcome.Failure -> _uiState.update { it.copy(saveInProgress = false, saveError = result.message) }
            }
        }
    }

    fun delete(id: Int) {
        viewModelScope.launch {
            repo.delete(id)
            _uiState.update { it.copy(pendingDelete = null) }
            reloadQuietly()
        }
    }
}
