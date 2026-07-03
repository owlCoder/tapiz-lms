package rs.tapizlabs.lms.ui.assistant.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.AttendanceStats
import rs.tapizlabs.lms.data.model.AvailableStudent
import rs.tapizlabs.lms.data.model.DocumentTree
import rs.tapizlabs.lms.data.model.EnrolledStudent
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.model.UpdateSubjectRequest
import rs.tapizlabs.lms.data.repository.AssistantAttendanceRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.data.repository.DocumentRepository
import rs.tapizlabs.lms.data.repository.toUnit
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AssistantSubjectDetailUiState(
    val loading: Boolean = true,
    val subject: Subject? = null,
    val roster: List<EnrolledStudent> = emptyList(),
    val stats: AttendanceStats? = null, // attendance summary for the charts card (gated; null if locked)
    val error: String? = null,
    val busy: Boolean = false,          // a mutation (edit/archive/enroll) is in flight
    val message: String? = null,        // transient success/info toast text
    // ── Add-students picker ──────────────────────────────────────────────────
    val pickerQuery: String = "",
    val pickerLoading: Boolean = false,
    val pickerResults: List<AvailableStudent> = emptyList(),
    val selectedToEnroll: Set<Int> = emptySet(),
    // ── Shared documents (read-only tree; gated 'documents') ─────────────────
    val documents: DocumentTree? = null,
    val documentsLocked: Boolean = false, // plan excludes 'documents' (403)
    /** Count of newly-shared documents not yet seen (badge). */
    val unseenDocuments: Int = 0,
)

/**
 * One assistant subject: its info, roster, edit, archive/dearchive, and the
 * add-students picker (search available → select → single/bulk enroll). All
 * mutations refresh the affected data and surface a transient [message].
 */
@HiltViewModel
class AssistantSubjectDetailViewModel @Inject constructor(
    private val repo: AssistantSubjectsRepository,
    private val attendanceRepo: AssistantAttendanceRepository,
    private val documentRepo: DocumentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantSubjectDetailUiState())
    val state: StateFlow<AssistantSubjectDetailUiState> = _state.asStateFlow()

    private var subjectId: Int = 0
    private var searchJob: Job? = null

    fun bind(id: Int, fallbackName: String) {
        if (subjectId == id && _state.value.subject != null) return
        subjectId = id
        _state.update { it.copy(subject = it.subject ?: Subject(id = id, name = fallbackName)) }
        load()
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            // Identify this subject from the active/archived lists, then its roster.
            val active = (repo.subjects(archived = false) as? Outcome.Success)?.data.orEmpty()
            val archived = (repo.subjects(archived = true) as? Outcome.Success)?.data.orEmpty()
            val subject = (active + archived).firstOrNull { it.id == subjectId } ?: _state.value.subject

            when (val r = repo.enrolledStudents(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, subject = subject, roster = r.data) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, subject = subject, error = r.message) }
            }

            // Attendance summary for the charts card — best-effort and gated
            // ('analytics'); a 403/failure just hides the card, never errors.
            (attendanceRepo.stats(subjectId) as? Outcome.Success)?.let { ok ->
                _state.update { it.copy(stats = ok.data) }
            }

            // Shared documents tree — gated ('documents'). A 403 maps to a lock
            // (visible-but-locked), any other failure just leaves the tree empty.
            when (val docs = documentRepo.tree(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(documents = docs.data, documentsLocked = false) }
                is Outcome.Failure -> if (docs.isFeatureLocked) _state.update { it.copy(documentsLocked = true) }
            }
            // Unseen-shared badge — best-effort; a lock/failure just shows no badge.
            (documentRepo.unseenCount() as? Outcome.Success)?.let { ok ->
                _state.update { it.copy(unseenDocuments = ok.data) }
            }
        }
    }

    /** Mark all shared documents seen, clearing the badge (best-effort). */
    fun markDocumentsSeen() {
        if (_state.value.unseenDocuments == 0) return
        viewModelScope.launch {
            if (documentRepo.markSeen() is Outcome.Success) {
                _state.update { it.copy(unseenDocuments = 0) }
            }
        }
    }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    // ── Shared-document mutations (rename / delete) ──────────────────────────
    fun renameDocument(documentId: Int, title: String) = mutate(CurrentStrings.value.assistantDocumentRenamedToast) {
        documentRepo.renameDocument(subjectId, documentId, title).also { if (it is Outcome.Success) reloadDocuments() }
    }

    fun deleteDocument(documentId: Int) = mutate(CurrentStrings.value.assistantDocumentDeletedToast) {
        documentRepo.deleteDocument(subjectId, documentId).also { if (it is Outcome.Success) reloadDocuments() }
    }

    fun renameFolder(folderId: Int, name: String) = mutate(CurrentStrings.value.assistantFolderRenamedToast) {
        documentRepo.renameFolder(subjectId, folderId, name).also { if (it is Outcome.Success) reloadDocuments() }
    }

    fun deleteFolder(folderId: Int) = mutate(CurrentStrings.value.assistantFolderDeletedToast) {
        documentRepo.deleteFolder(subjectId, folderId).also { if (it is Outcome.Success) reloadDocuments() }
    }

    private suspend fun reloadDocuments() {
        (documentRepo.tree(subjectId) as? Outcome.Success)?.let { ok ->
            _state.update { it.copy(documents = ok.data) }
        }
    }

    fun save(req: UpdateSubjectRequest) = mutate(CurrentStrings.value.assistantSubjectSavedToast) { repo.updateSubject(subjectId, req).toUnit() }

    fun archive(onArchived: () -> Unit) = mutate(CurrentStrings.value.assistantSubjectArchivedToast, onDone = onArchived) { repo.archiveSubject(subjectId) }

    fun activate() = mutate(CurrentStrings.value.assistantSubjectActivatedToast) {
        repo.activateSubject(subjectId).also { if (it is Outcome.Success) load() }
    }

    fun unenroll(studentId: Int) = mutate(CurrentStrings.value.assistantStudentUnenrolledToast) {
        repo.unenroll(subjectId, studentId).also { if (it is Outcome.Success) reloadRoster() }
    }

    // ── Add-students picker ─────────────────────────────────────────────────
    fun setPickerQuery(q: String) {
        _state.update { it.copy(pickerQuery = q) }
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            delay(300) // debounce
            _state.update { it.copy(pickerLoading = true) }
            when (val r = repo.availableStudents(subjectId, q)) {
                is Outcome.Success -> _state.update { it.copy(pickerLoading = false, pickerResults = r.data.data) }
                is Outcome.Failure -> _state.update { it.copy(pickerLoading = false, error = r.message) }
            }
        }
    }

    fun toggleSelected(studentId: Int) = _state.update {
        val next = it.selectedToEnroll.toMutableSet().apply { if (!add(studentId)) remove(studentId) }
        it.copy(selectedToEnroll = next)
    }

    fun resetPicker() = _state.update {
        it.copy(pickerQuery = "", pickerResults = emptyList(), selectedToEnroll = emptySet())
    }

    fun enrollSelected(onDone: () -> Unit) {
        val ids = _state.value.selectedToEnroll.toList()
        if (ids.isEmpty()) return
        mutate(onDone = { resetPicker(); onDone() }, successText = CurrentStrings.value.assistantEnrolledCountToast(ids.size)) {
            val result = if (ids.size == 1) repo.enroll(subjectId, ids.first()).toUnit()
            else repo.enrollBulk(subjectId, ids).toUnit()
            result.also { if (it is Outcome.Success) reloadRoster() }
        }
    }

    private suspend fun reloadRoster() {
        (repo.enrolledStudents(subjectId) as? Outcome.Success)?.let { ok ->
            _state.update { it.copy(roster = ok.data) }
        }
    }

    private fun mutate(
        successText: String,
        onDone: () -> Unit = {},
        block: suspend () -> Outcome<*>,
    ) {
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val r = block()) {
                is Outcome.Success -> {
                    _state.update { it.copy(busy = false, message = successText) }
                    onDone()
                }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
            }
        }
    }
}
