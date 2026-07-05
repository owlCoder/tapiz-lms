package rs.tapizlabs.lms.admin.ui.audit

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.AuditRepository
import rs.tapizlms.sdk.generated.apis.AuditApi
import rs.tapizlms.sdk.generated.models.AuditGetAll200ResponseDataInner
import javax.inject.Inject

data class AuditUiState(
    val isLoading: Boolean = false,
    val refreshing: Boolean = false,
    val items: List<AuditGetAll200ResponseDataInner> = emptyList(),
    val page: Int = 1,
    val totalPages: Int = 1,
    val actionFilter: AuditApi.ActionAuditGetAll? = null,
    val error: String? = null,
)

@HiltViewModel
class AuditViewModel @Inject constructor(
    private val repo: AuditRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(AuditUiState())
    val uiState: StateFlow<AuditUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun onActionFilterChange(action: AuditApi.ActionAuditGetAll?) {
        _uiState.update { it.copy(actionFilter = action) }
        load()
    }

    fun load(page: Int = 1) {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch { fetch(page) }
    }

    /** Pull-to-refresh — re-fetches the current page, keeps the existing list visible. */
    fun refresh() {
        _uiState.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch(_uiState.value.page) }
    }

    private suspend fun fetch(page: Int) {
        val state = _uiState.value
        when (val result = repo.getAll(page = page, action = state.actionFilter)) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, items = result.data.data, page = result.data.page, totalPages = result.data.totalPages) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }
}
