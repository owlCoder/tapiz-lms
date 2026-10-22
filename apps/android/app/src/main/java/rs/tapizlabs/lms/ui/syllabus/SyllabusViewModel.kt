package rs.tapizlabs.lms.ui.syllabus

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.SyllabusAccess
import javax.inject.Inject

data class SyllabusState(
    val subjects: List<Subject> = emptyList(), val subjectId: Int? = null,
    val weeks: List<SyllabusWeek> = emptyList(), val materials: Map<Int, Material> = emptyMap(),
    val loading: Boolean = true, val error: String? = null,
    val materialsLoading: Boolean = false, val materialsLocked: Boolean = false, val materialsError: String? = null,
    val selectedMaterial: Int? = null, val openingAttachment: Int? = null, val attachmentError: String? = null,
) {
    val detail get() = materials[selectedMaterial]
}

@HiltViewModel
class SyllabusViewModel @Inject constructor(private val repo: SyllabusAccess, private val saved: SavedStateHandle) : ViewModel() {
    private val _state = MutableStateFlow(SyllabusState(subjectId = saved["subject"], selectedMaterial = saved["material"]))
    val state = _state.asStateFlow()
    private var loadJob: Job? = null
    private var materialsJob: Job? = null
    private var downloadJob: Job? = null
    private var bound = false

    fun bind(subjectId: Int?) {
        if (bound) return
        bound = true
        load(subjectId ?: _state.value.subjectId)
    }
    fun select(subjectId: Int) {
        if (_state.value.subjectId == subjectId) return
        close(); load(subjectId)
    }
    fun refresh() = load(_state.value.subjectId, refresh = true)
    private fun load(subjectId: Int?, refresh: Boolean = false) {
        // Repeated refresh taps share the active read, while a subject switch cancels it.
        if (loadJob?.isActive == true && (subjectId == null || subjectId == _state.value.subjectId)) return
        loadJob?.cancel(); materialsJob?.cancel(); downloadJob?.cancel()
        _state.update { it.copy(subjectId = subjectId, loading = true, weeks = emptyList(), materials = emptyMap(), error = null,
            materialsLoading = false, materialsLocked = false, materialsError = null, openingAttachment = null, attachmentError = null) }
        loadJob = viewModelScope.launch {
            val subjects = if (refresh || _state.value.subjects.isEmpty()) when (val result = repo.subjects()) {
                is Outcome.Success -> result.data
                is Outcome.Failure -> { _state.update { it.copy(loading = false, error = result.message) }; return@launch }
            } else _state.value.subjects
            val selected = subjectId?.takeIf { id -> subjects.any { it.id == id } } ?: subjects.firstOrNull()?.id
            saved["subject"] = selected
            _state.update { it.copy(subjects = subjects, subjectId = selected) }
            if (selected != null) when (val result = repo.weeks(selected)) {
                is Outcome.Success -> _state.update { it.copy(weeks = result.data.sortedBy { week -> week.weekNumber }) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(loading = false) }
            if (_state.value.weeks.any { it.materialIds.isNotEmpty() }) loadMaterials(refresh)
        }
    }
    fun retryMaterials() = loadMaterials(refresh = true)
    private fun loadMaterials(refresh: Boolean) {
        if (materialsJob?.isActive == true) return
        val subject = _state.value.subjectId ?: return
        _state.update { it.copy(materialsLoading = true, materialsLocked = false, materialsError = null) }
        materialsJob = viewModelScope.launch {
            when (val result = repo.materials(subject, refresh)) {
                is Outcome.Success -> {
                    // Keep only links resolved by the subject-scoped, visibility-filtered API.
                    val ids = _state.value.weeks.flatMap { it.materialIds }.toSet()
                    val visible = result.data.filter { it.id in ids }.associateBy { it.id }
                    _state.update { it.copy(materials = visible) }
                    if (_state.value.selectedMaterial !in visible) close()
                }
                is Outcome.Failure -> {
                    if (result.isFeatureLocked) close()
                    _state.update { it.copy(materials = if (result.isFeatureLocked) emptyMap() else it.materials,
                        materialsLocked = result.isFeatureLocked, materialsError = if (result.isFeatureLocked) null else result.message) }
                }
            }
            _state.update { it.copy(materialsLoading = false) }
        }
    }
    fun open(id: Int) {
        if (id !in _state.value.materials) return
        downloadJob?.cancel()
        saved["material"] = id
        _state.update { it.copy(selectedMaterial = id, openingAttachment = null, attachmentError = null) }
    }
    fun close() {
        downloadJob?.cancel()
        saved["material"] = null
        _state.update { it.copy(selectedMaterial = null, openingAttachment = null, attachmentError = null) }
    }
    fun download(id: Int) {
        if (downloadJob?.isActive == true || _state.value.detail?.attachments?.none { it.id == id } != false) return
        _state.update { it.copy(openingAttachment = id, attachmentError = null) }
        downloadJob = viewModelScope.launch {
            val result = repo.openAttachment(id)
            _state.update { it.copy(openingAttachment = null, attachmentError = (result as? Outcome.Failure)?.message) }
        }
    }
}
