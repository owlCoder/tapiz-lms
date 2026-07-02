package rs.tapizlabs.lms.admin.ui.dashboard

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
import rs.tapizlms.sdk.generated.models.BillingAnalytics200Response
import javax.inject.Inject

data class DashboardUiState(
    val isLoading: Boolean = true,
    val data: BillingAnalytics200Response? = null,
    val error: String? = null,
)

@HiltViewModel
class DashboardViewModel @Inject constructor(
    private val billingRepository: BillingRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(DashboardUiState())
    val uiState: StateFlow<DashboardUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val outcome = billingRepository.getAnalytics()) {
                is Outcome.Success -> _uiState.update { it.copy(isLoading = false, data = outcome.data, error = null) }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = outcome.message) }
            }
        }
    }
}
