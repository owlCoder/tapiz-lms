package rs.tapizlms.app.ui.assistant.forms

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.FormDetail
import rs.tapizlms.app.data.model.FormResponseStats
import rs.tapizlms.app.data.model.FormResponses
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.data.repository.AssistantReadRepository
import javax.inject.Inject

data class FormsListUiState(
    val loading: Boolean = true,
    val locked: Boolean = false,    // plan doesn't include 'forms' (403)
    val error: String? = null,
    val forms: List<FormSummary> = emptyList(),
)

@HiltViewModel
class AssistantFormsViewModel @Inject constructor(
    private val repo: AssistantReadRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(FormsListUiState())
    val state: StateFlow<FormsListUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null, locked = false) }
        viewModelScope.launch {
            when (val r = repo.forms()) {
                is Outcome.Success -> _state.update { it.copy(loading = false, forms = r.data) }
                is Outcome.Failure ->
                    if (r.isFeatureLocked) _state.update { it.copy(loading = false, locked = true) }
                    else _state.update { it.copy(loading = false, error = r.message) }
            }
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
