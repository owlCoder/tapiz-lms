package rs.tapizlabs.lms.ui.posts

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.AttachmentDownloader
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.data.repository.PostRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class PostsState(
    val loading: Boolean = true, val loadingMore: Boolean = false, val busy: Boolean = false,
    val manager: Boolean = false, val error: String? = null, val posts: List<PostSummary> = emptyList(),
    val page: Int = 0, val totalPages: Int = 0, val detail: PostDetail? = null,
    val detailLoading: Boolean = false, val changed: Int = 0,
)
@HiltViewModel
class PostsViewModel @Inject constructor(
    private val repo: PostRepository, private val auth: AuthRepository, private val downloader: AttachmentDownloader,
) : ViewModel() {
    private val _state = MutableStateFlow(PostsState())
    val state = _state.asStateFlow()
    private var subjectId = 0
    private var job: Job? = null
    private var detailJob: Job? = null
    fun bind(id: Int) { subjectId = id; load() }
    fun load(more: Boolean = false) {
        if (more && (_state.value.loadingMore || _state.value.page >= _state.value.totalPages)) return
        job?.cancel()
        job = viewModelScope.launch {
            val manager = auth.role.first() == "assistant"
            _state.update { it.copy(loading = !more, loadingMore = more, error = null, manager = manager) }
            when (val result = repo.page(subjectId, if (more) _state.value.page + 1 else 1)) {
                is Outcome.Success -> _state.update { it.copy(posts = ((if (more) it.posts else emptyList()) + result.data.posts).distinctBy { row -> row.id }, page = result.data.page, totalPages = result.data.totalPages) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(loading = false, loadingMore = false) }
        }
    }
    fun open(id: Int) { detailJob?.cancel(); detailJob = viewModelScope.launch {
        _state.update { it.copy(detailLoading = true, detail = null, error = null) }
        when (val result = repo.detail(id)) {
            is Outcome.Success -> _state.update { it.copy(detail = result.data) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
        _state.update { it.copy(detailLoading = false) }
    } }
    fun close() { detailJob?.cancel(); _state.update { it.copy(detail = null, detailLoading = false) } }
    fun save(id: Int?, title: String, content: String, published: Boolean) = mutate {
        when (val result = repo.save(subjectId, id, title, content, published)) {
            is Outcome.Success -> { open(result.data); Outcome.Success(Unit) }
            is Outcome.Failure -> result
        }
    }
    fun publish(post: PostDetail) = mutate { repo.publish(subjectId, post.id, !post.isPublished) }
    fun pin(post: PostDetail) = mutate { repo.pin(subjectId, post.id, post.pinnedAt == null) }
    fun delete(post: PostDetail) = mutate { repo.delete(subjectId, post.id).also { if (it is Outcome.Success) close() } }
    fun vote(optionId: Int) = mutate { repo.vote(requireNotNull(_state.value.detail).id, optionId) }
    fun attachment(id: Int) { viewModelScope.launch {
        when (val result = repo.attachmentUrl(id)) {
            is Outcome.Success -> if (!downloader.openUrl(result.data)) _state.update { it.copy(error = CurrentStrings.value.errorNoAppToOpenSaved) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
    } }
    private fun mutate(action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            when (val result = action()) {
                is Outcome.Success -> {
                    _state.update { it.copy(changed = it.changed + 1) }
                    _state.value.detail?.let { open(it.id) }
                    load()
                }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(busy = false) }
        }
    }
}
