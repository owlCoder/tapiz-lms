package rs.tapizlabs.lms.admin.ui.billing

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.BillingRepository
import rs.tapizlms.sdk.generated.apis.BillingApi
import rs.tapizlms.sdk.generated.models.BillingList200ResponseInner
import javax.inject.Inject

data class BillingListUiState(
    val isLoading: Boolean = true,
    val refreshing: Boolean = false,
    val invoices: List<BillingList200ResponseInner> = emptyList(),
    val statusFilter: BillingApi.StatusBillingList? = null,
    val search: String = "",
    val error: String? = null,
)

@HiltViewModel
class BillingListViewModel @Inject constructor(
    private val repository: BillingRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(BillingListUiState())
    val uiState: StateFlow<BillingListUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun onSearchChange(value: String) {
        _uiState.update { it.copy(search = value) }
        load()
    }

    fun onStatusFilterChange(status: BillingApi.StatusBillingList?) {
        _uiState.update { it.copy(statusFilter = status) }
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
        val state = _uiState.value
        when (val outcome = repository.list(status = state.statusFilter, search = state.search.ifBlank { null })) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, invoices = outcome.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = outcome.message) }
        }
    }
}
