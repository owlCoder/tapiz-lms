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
import rs.tapizlabs.lms.admin.data.repository.PrimedAnalyticsHolder
import rs.tapizlms.sdk.generated.models.BillingAnalytics200Response
import javax.inject.Inject

data class DashboardUiState(
    val isLoading: Boolean = true,
    val refreshing: Boolean = false,
    val data: BillingAnalytics200Response? = null,
    val error: String? = null,
)

@HiltViewModel
class DashboardViewModel @Inject constructor(
    private val billingRepository: BillingRepository,
    private val primedAnalytics: PrimedAnalyticsHolder,
) : ViewModel() {

    private val _uiState = MutableStateFlow(DashboardUiState())
    val uiState: StateFlow<DashboardUiState> = _uiState.asStateFlow()

    init {
        val primed = primedAnalytics.consume()
        if (primed != null) {
            // RootViewModel already fetched this during cold-start priming — consume it
            // directly instead of re-fetching, so there's no second round trip and no
            // skeleton flash right after SessionLoadingScreen.
            _uiState.update { it.copy(isLoading = false, data = primed, error = null) }
        } else {
            load()
        }
    }

    /** First/empty load — shows the skeleton. */
    fun load() {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    /** Pull-to-refresh — keeps existing content, shows only the pull-to-refresh spinner. */
    fun pullRefresh() {
        _uiState.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        when (val outcome = billingRepository.getAnalytics()) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, data = outcome.data, error = null) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = outcome.message) }
        }
    }
}
