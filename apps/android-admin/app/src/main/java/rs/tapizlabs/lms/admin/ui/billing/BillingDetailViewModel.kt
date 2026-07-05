package rs.tapizlabs.lms.admin.ui.billing

import androidx.lifecycle.SavedStateHandle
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
import rs.tapizlms.sdk.generated.models.BillingGet200Response
import rs.tapizlms.sdk.generated.models.BillingMarkPaidRequest
import rs.tapizlms.sdk.generated.models.BillingVoidRequest
import javax.inject.Inject

data class BillingDetailUiState(
    val isLoading: Boolean = true,
    val refreshing: Boolean = false,
    val invoice: BillingGet200Response? = null,
    val error: String? = null,
    val isActionInProgress: Boolean = false,
    val actionError: String? = null,
    val actionMessage: String? = null,
)

@HiltViewModel
class BillingDetailViewModel @Inject constructor(
    private val repository: BillingRepository,
    savedStateHandle: SavedStateHandle,
) : ViewModel() {

    private val invoiceId: Int = checkNotNull(savedStateHandle["invoiceId"])

    private val _uiState = MutableStateFlow(BillingDetailUiState())
    val uiState: StateFlow<BillingDetailUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun load() {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    /** Pull-to-refresh — keeps the existing invoice visible, shows only the spinner. */
    fun refresh() {
        _uiState.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        when (val outcome = repository.get(invoiceId)) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, invoice = outcome.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = outcome.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-loaded invoice. */
    private fun reloadQuietly() {
        if (_uiState.value.invoice == null) load() else refresh()
    }

    fun issue() {
        runAction { repository.issue(invoiceId) }
    }

    fun markPaid(paymentRef: String) {
        runAction { repository.markPaid(invoiceId, BillingMarkPaidRequest(paymentRef = paymentRef)) }
    }

    fun void(reason: String) {
        runAction { repository.void(invoiceId, BillingVoidRequest(reason = reason)) }
    }

    fun regeneratePdf(onDone: () -> Unit) {
        _uiState.update { it.copy(isActionInProgress = true, actionError = null) }
        viewModelScope.launch {
            when (val outcome = repository.regeneratePdf(invoiceId)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(isActionInProgress = false) }
                    onDone()
                }
                is Outcome.Failure -> _uiState.update { it.copy(isActionInProgress = false, actionError = outcome.message) }
            }
        }
    }

    private fun runAction(block: suspend () -> Outcome<*>) {
        _uiState.update { it.copy(isActionInProgress = true, actionError = null) }
        viewModelScope.launch {
            when (val outcome = block()) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(isActionInProgress = false) }
                    reloadQuietly()
                }
                is Outcome.Failure -> _uiState.update { it.copy(isActionInProgress = false, actionError = outcome.message) }
            }
        }
    }
}
