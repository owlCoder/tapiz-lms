package rs.tapizlabs.lms.ui.practical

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
import rs.tapizlabs.lms.data.repository.PracticalRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class PracticalState(
    val loading: Boolean = true, val detailLoading: Boolean = false, val busy: Boolean = false,
    val manager: Boolean = false, val error: String? = null, val changed: Int = 0,
    val activities: List<PracticalActivity> = emptyList(), val activity: PracticalActivity? = null,
    val mine: PracticalSubmission? = null, val submissions: List<PracticalSubmission> = emptyList(),
)
@HiltViewModel
class PracticalViewModel @Inject constructor(private val repo: PracticalRepository, private val auth: AuthRepository, private val downloader: AttachmentDownloader) : ViewModel() {
    private val _state = MutableStateFlow(PracticalState())
    val state = _state.asStateFlow()
    private var subjectId = 0
    private var detailJob: Job? = null
    fun bind(id: Int) { subjectId = id; load() }
    fun load() { viewModelScope.launch {
        val manager = auth.role.first() == "assistant"
        _state.update { it.copy(loading = true, error = null, manager = manager) }
        when (val result = repo.activities(subjectId)) {
            is Outcome.Success -> _state.update { it.copy(activities = result.data) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
        _state.update { it.copy(loading = false) }
    } }
    fun open(id: Int) {
        detailJob?.cancel()
        detailJob = viewModelScope.launch {
            _state.update { it.copy(detailLoading = true, activity = null, mine = null, submissions = emptyList(), error = null) }
            when (val result = repo.detail(id)) {
                is Outcome.Success -> _state.update { it.copy(activity = result.data) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            if (_state.value.manager) when (val result = repo.submissions(id)) {
                is Outcome.Success -> _state.update { it.copy(submissions = result.data) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            } else when (val result = repo.mySubmission(id)) {
                is Outcome.Success -> _state.update { it.copy(mine = result.data) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(detailLoading = false) }
        }
    }
    fun close() { if (!_state.value.busy) { detailJob?.cancel(); _state.update { it.copy(activity = null, detailLoading = false) } } }
    fun submit(uri: Uri) = mutate { repo.submit(requireNotNull(_state.value.activity), uri) }
    fun delete(file: PracticalFile) = mutate { repo.deleteFile(requireNotNull(_state.value.activity).id, file.id) }
    fun grade(submission: PracticalSubmission, score: Double?, comment: String) = mutate { repo.grade(submission.id, score, comment) }
    fun download(file: PracticalFile, submission: Boolean) { viewModelScope.launch {
        when (val result = repo.download(file.id, submission)) {
            is Outcome.Success -> if (!downloader.openUrl(result.data)) _state.update { it.copy(error = CurrentStrings.value.errorNoAppToOpenSaved) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
    } }
    private fun mutate(action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            when (val result = action()) {
                is Outcome.Success -> { _state.update { it.copy(changed = it.changed + 1) }; _state.value.activity?.let { open(it.id) } }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(busy = false) }
        }
    }
}
