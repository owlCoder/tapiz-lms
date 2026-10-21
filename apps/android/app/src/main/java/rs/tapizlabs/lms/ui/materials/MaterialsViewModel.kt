package rs.tapizlabs.lms.ui.materials

import android.net.Uri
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
import rs.tapizlabs.lms.data.repository.MaterialRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class MaterialsState(val loading: Boolean = true, val loadingMore: Boolean = false, val busy: Boolean = false,
    val manager: Boolean = false, val error: String? = null, val changed: Int = 0, val detailLoading: Boolean = false,
    val page: Int = 0, val totalPages: Int = 0, val materials: List<Material> = emptyList(), val detail: Material? = null)
@HiltViewModel
class MaterialsViewModel @Inject constructor(private val repo: MaterialRepository, private val auth: AuthRepository, private val downloader: AttachmentDownloader) : ViewModel() {
    private val _state = MutableStateFlow(MaterialsState())
    val state = _state.asStateFlow()
    private var subject = 0
    private var loadJob: Job? = null
    private var detailJob: Job? = null
    fun bind(id: Int) { subject = id; load() }
    fun load(more: Boolean = false) {
        if (more && (_state.value.loadingMore || _state.value.page >= _state.value.totalPages)) return
        loadJob?.cancel(); loadJob = viewModelScope.launch {
            val manager = auth.role.first() == "assistant"
            _state.update { it.copy(loading = !more, loadingMore = more, manager = manager, error = null) }
            when (val result = repo.page(subject, if (more) _state.value.page + 1 else 1)) {
                is Outcome.Success -> _state.update { it.copy(materials = ((if (more) it.materials else emptyList()) + result.data.materials).distinctBy { row -> row.id }, page = result.data.page, totalPages = result.data.totalPages) }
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
    fun close() { if (!_state.value.busy) { detailJob?.cancel(); _state.update { it.copy(detail = null, detailLoading = false) } } }
    fun save(id: Int?, title: String, description: String, folder: String) = mutate {
        when (val result = repo.save(subject, id, title, description, folder)) {
            is Outcome.Success -> { open(result.data); Outcome.Success(Unit) }
            is Outcome.Failure -> result
        }
    }
    fun upload(uri: Uri) = mutate { repo.upload(subject, requireNotNull(_state.value.detail).id, uri) }
    fun delete() = mutate { repo.delete(subject, requireNotNull(_state.value.detail).id).also { if (it is Outcome.Success) _state.update { it.copy(detail = null) } } }
    fun deleteAttachment(file: MaterialAttachment) = mutate { repo.deleteAttachment(subject, requireNotNull(_state.value.detail).id, file.id) }
    fun download(file: MaterialAttachment) { viewModelScope.launch {
        when (val result = repo.download(file.id)) {
            is Outcome.Success -> if (!downloader.openUrl(result.data)) _state.update { it.copy(error = CurrentStrings.value.errorNoAppToOpenSaved) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
    } }
    private fun mutate(action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            when (val result = action()) {
                is Outcome.Success -> { _state.update { it.copy(changed = it.changed + 1) }; _state.value.detail?.let { open(it.id) }; load() }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(busy = false) }
        }
    }
}
