package rs.tapizlabs.lms.ui.materials

import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.MaterialAccess
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class MaterialsState(val loading: Boolean = true, val loadingMore: Boolean = false, val busy: Boolean = false,
    val manager: Boolean = false, val error: String? = null, val changed: Int = 0, val detailLoading: Boolean = false,
    val page: Int = 0, val totalPages: Int = 0, val materials: List<Material> = emptyList(), val detail: Material? = null,
    val selectedId: Int? = null, val detailError: String? = null, val openingAttachment: Int? = null)

@HiltViewModel
class MaterialsViewModel @Inject constructor(private val repo: MaterialAccess, private val environment: MaterialsEnvironment) : ViewModel() {
    private val _state = MutableStateFlow(MaterialsState())
    val state = _state.asStateFlow()
    private var subject = 0
    private var roleKnown = false
    private var loadJob: Job? = null
    private var detailJob: Job? = null
    private var mutationJob: Job? = null
    private var downloadJob: Job? = null

    fun bind(id: Int) {
        if (id <= 0 || subject == id) return
        loadJob?.cancel(); detailJob?.cancel(); mutationJob?.cancel(); downloadJob?.cancel()
        subject = id; roleKnown = false
        _state.value = MaterialsState()
        load()
    }
    fun load(more: Boolean = false) {
        if (subject <= 0 || _state.value.busy) return
        if (more && (_state.value.loading || _state.value.loadingMore || _state.value.page >= _state.value.totalPages)) return
        // Coalesce repeated refresh taps; a fresh first page may replace an active pagination read.
        if (loadJob?.isActive == true && (more || !_state.value.loadingMore)) return
        loadJob?.cancel()
        val page = if (more) _state.value.page + 1 else 1
        _state.update { it.copy(loading = !more, loadingMore = more, error = null) }
        loadJob = viewModelScope.launch {
            if (!roleKnown) { val manager = environment.isManager(); _state.update { it.copy(manager = manager) }; roleKnown = true }
            when (val result = repo.page(subject, page)) {
                is Outcome.Success -> _state.update { it.copy(materials = ((if (more) it.materials else emptyList()) + result.data.materials).distinctBy { row -> row.id }, page = result.data.page, totalPages = result.data.totalPages) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(loading = false, loadingMore = false) }
        }
    }
    fun open(id: Int) {
        if (id <= 0 || _state.value.busy || (_state.value.selectedId == id && (_state.value.detail != null || detailJob?.isActive == true))) return
        detailJob?.cancel(); downloadJob?.cancel()
        _state.update { it.copy(selectedId = id, detail = null, detailLoading = true, detailError = null, error = null, openingAttachment = null) }
        detailJob = viewModelScope.launch { readDetail(id) }
    }
    fun refreshDetail() {
        val id = _state.value.selectedId ?: return
        if (_state.value.busy || detailJob?.isActive == true) return
        detailJob = viewModelScope.launch { readDetail(id) }
    }
    private suspend fun readDetail(id: Int) {
        _state.update { it.copy(detailLoading = true, detailError = null) }
        when (val result = repo.detail(id)) {
            is Outcome.Success -> _state.update { it.copy(detail = result.data, materials = it.materials.map { row -> if (row.id == id) result.data else row }) }
            is Outcome.Failure -> _state.update { it.copy(detailError = result.message) }
        }
        _state.update { it.copy(detailLoading = false) }
    }
    fun close() {
        if (_state.value.busy) return
        detailJob?.cancel(); downloadJob?.cancel()
        _state.update { it.copy(selectedId = null, detail = null, detailLoading = false, detailError = null, error = null, openingAttachment = null) }
    }
    fun save(id: Int?, title: String, description: String, folder: String) {
        val subjectId = subject
        val previous = _state.value.detail?.takeIf { it.id == id } ?: _state.value.materials.find { it.id == id }
        // Folder participates in the API sort order, so moving folders must reconcile pagination.
        mutate(reloadList = id == null || previous?.folder != folder.trim()) { repo.save(subjectId, id, title, description, folder) }
    }
    fun upload(uri: Uri) {
        val id = _state.value.detail?.id ?: return
        val subjectId = subject
        mutate { repo.upload(subjectId, id, uri).target(id) }
    }
    fun delete() {
        val id = _state.value.detail?.id ?: return
        val subjectId = subject
        mutate(reloadList = true) { repo.delete(subjectId, id).target(null) }
    }
    fun deleteAttachment(file: MaterialAttachment) {
        val material = _state.value.detail ?: return
        if (material.attachments.none { it.id == file.id }) return
        val subjectId = subject
        mutate { repo.deleteAttachment(subjectId, material.id, file.id).target(material.id) }
    }
    fun download(file: MaterialAttachment) {
        if (_state.value.busy || downloadJob?.isActive == true || _state.value.detail?.attachments?.none { it.id == file.id } != false) return
        _state.update { it.copy(openingAttachment = file.id, error = null) }
        downloadJob = viewModelScope.launch {
            val message = when (val result = repo.download(file.id)) {
                is Outcome.Success -> if (environment.openUrl(result.data)) null else CurrentStrings.value.errorNoAppToOpenSaved
                is Outcome.Failure -> result.message
            }
            _state.update { it.copy(error = message, openingAttachment = null) }
        }
    }
    private fun Outcome<Unit>.target(id: Int?): Outcome<Int?> = when (this) {
        is Outcome.Success -> Outcome.Success(id)
        is Outcome.Failure -> this
    }
    private fun mutate(reloadList: Boolean = false, action: suspend () -> Outcome<Int?>) {
        if (subject <= 0 || _state.value.busy) return
        // Publish the guard before launching so consecutive UI events cannot both mutate.
        loadJob?.cancel(); detailJob?.cancel(); downloadJob?.cancel()
        _state.update { it.copy(busy = true, loading = false, loadingMore = false, openingAttachment = null, error = null, detailError = null) }
        mutationJob = viewModelScope.launch {
            when (val result = action()) {
                is Outcome.Success -> {
                    val id = result.data
                    _state.update { it.copy(changed = it.changed + 1, selectedId = id, detail = if (id == it.detail?.id) it.detail else null, detailLoading = false) }
                    if (id != null) readDetail(id)
                    _state.update { it.copy(busy = false) }
                    // Edits/uploads patch loaded pages in place. Only create/delete changes list membership.
                    if (reloadList) load()
                }
                is Outcome.Failure -> _state.update { it.copy(error = result.message, busy = false, detailLoading = false) }
            }
        }
    }
}
