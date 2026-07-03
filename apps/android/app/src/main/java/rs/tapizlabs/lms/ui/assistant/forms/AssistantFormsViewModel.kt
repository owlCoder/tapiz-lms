package rs.tapizlabs.lms.ui.assistant.forms

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.FormDetail
import rs.tapizlabs.lms.data.model.FormResponseStats
import rs.tapizlabs.lms.data.model.FormResponses
import rs.tapizlabs.lms.data.model.FormSummary
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.AssistantReadRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.data.repository.FormInput
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class FormsListUiState(
    val loading: Boolean = true,
    val locked: Boolean = false,    // plan doesn't include 'forms' (403)
    val error: String? = null,
    val forms: List<FormSummary> = emptyList(),
    val subjects: List<Subject> = emptyList(),
    val busy: Boolean = false,
    val createOpen: Boolean = false,
    /** Full form (with questions) being edited; null while creating or closed. */
    val editingForm: FormDetail? = null,
    /** True while the editing form's detail is being fetched. */
    val editLoading: Boolean = false,
    /** One-shot success message surfaced as a toast, then cleared. */
    val message: String? = null,
) {
    /** The create/edit builder sheet is open. */
    val sheetOpen: Boolean get() = createOpen || editingForm != null || editLoading
}

@HiltViewModel
class AssistantFormsViewModel @Inject constructor(
    private val repo: AssistantReadRepository,
    private val subjectsRepo: AssistantSubjectsRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(FormsListUiState())
    val state: StateFlow<FormsListUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null, locked = false) }
        viewModelScope.launch {
            (subjectsRepo.subjects(archived = false) as? Outcome.Success)?.let { ok ->
                _state.update { it.copy(subjects = ok.data) }
            }
            fetchForms()
        }
    }

    private suspend fun fetchForms() {
        when (val r = repo.forms()) {
            is Outcome.Success -> _state.update { it.copy(loading = false, forms = r.data) }
            is Outcome.Failure ->
                if (r.isFeatureLocked) _state.update { it.copy(loading = false, locked = true) }
                else _state.update { it.copy(loading = false, error = r.message) }
        }
    }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun openCreate() = _state.update { it.copy(createOpen = true, editingForm = null, error = null) }

    /** Open the builder to edit an existing form; fetches its full detail (questions) first. */
    fun openEdit(formId: Int) {
        _state.update { it.copy(editLoading = true, createOpen = false, editingForm = null, error = null) }
        viewModelScope.launch {
            when (val r = repo.form(formId)) {
                is Outcome.Success -> _state.update { it.copy(editLoading = false, editingForm = r.data) }
                is Outcome.Failure -> _state.update { it.copy(editLoading = false, error = r.message) }
            }
        }
    }

    fun closeSheet() = _state.update { it.copy(createOpen = false, editingForm = null, editLoading = false, error = null) }

    fun save(input: FormInput) {
        val editing = _state.value.editingForm
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            val result = if (editing != null) repo.updateForm(editing.id, input) else repo.createForm(input)
            when (result) {
                is Outcome.Success -> {
                    _state.update {
                        it.copy(
                            busy = false, createOpen = false, editingForm = null,
                            message = if (editing != null) CurrentStrings.value.assistantFormEditedToast else CurrentStrings.value.assistantFormCreatedToast,
                        )
                    }
                    fetchForms()
                }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = result.message) }
            }
        }
    }

    fun delete(formId: Int) {
        _state.update { s -> s.copy(forms = s.forms.filterNot { it.id == formId }) }
        viewModelScope.launch {
            if (repo.deleteForm(formId) is Outcome.Failure) fetchForms()
            else _state.update { it.copy(message = CurrentStrings.value.assistantFormDeletedToast) }
        }
    }
}

data class FormDetailUiState(
    val loading: Boolean = true,
    val locked: Boolean = false,    // plan doesn't include 'forms' (403)
    val error: String? = null,
    val form: FormDetail? = null,
    val responses: FormResponses? = null,
    val stats: FormResponseStats? = null,
) {
    val responseCount: Int get() = responses?.responses?.size ?: 0
}

@HiltViewModel
class AssistantFormDetailViewModel @Inject constructor(
    private val repo: AssistantReadRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(FormDetailUiState())
    val state: StateFlow<FormDetailUiState> = _state.asStateFlow()

    private var formId = 0

    fun bind(id: Int) {
        if (formId == id && _state.value.form != null) return
        formId = id
        load()
    }

    private fun load() {
        _state.update { it.copy(loading = true, error = null, locked = false) }
        viewModelScope.launch {
            when (val r = repo.form(formId)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, form = r.data) }
                is Outcome.Failure ->
                    if (r.isFeatureLocked) {
                        // Plan dropped 'forms' mid-session: lock instead of erroring,
                        // matching the list screen and the gating contract.
                        _state.update { it.copy(loading = false, locked = true) }
                        return@launch
                    } else {
                        _state.update { it.copy(loading = false, error = r.message) }
                    }
            }
            (repo.formResponses(formId) as? Outcome.Success)?.let { ok ->
                _state.update { it.copy(responses = ok.data) }
            }
            (repo.formResponseStats(formId) as? Outcome.Success)?.let { ok ->
                _state.update { it.copy(stats = ok.data) }
            }
        }
    }
}
