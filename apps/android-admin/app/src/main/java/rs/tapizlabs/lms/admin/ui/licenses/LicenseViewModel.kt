package rs.tapizlabs.lms.admin.ui.licenses

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.LicenseRepository
import rs.tapizlms.sdk.generated.apis.LicenseAdminApi
import rs.tapizlms.sdk.generated.models.LicenseAdminIssueRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner
import java.time.OffsetDateTime
import javax.inject.Inject

data class LicenseListUiState(
    val isLoading: Boolean = false,
    val licenses: List<LicenseAdminList200ResponseInner> = emptyList(),
    val statusFilter: LicenseAdminApi.StatusLicenseAdminList? = null,
    val search: String = "",
    val error: String? = null,
    val selected: LicenseAdminList200ResponseInner? = null,
    val actionInProgress: Boolean = false,
    val actionError: String? = null,
    val actionMessage: String? = null,
)

@HiltViewModel
class LicenseViewModel @Inject constructor(
    private val repo: LicenseRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(LicenseListUiState())
    val uiState: StateFlow<LicenseListUiState> = _uiState.asStateFlow()

    init {
        load()
    }

    fun onStatusFilterChange(status: LicenseAdminApi.StatusLicenseAdminList?) {
        _uiState.update { it.copy(statusFilter = status) }
        load()
    }

    fun onSearchChange(value: String) {
        _uiState.update { it.copy(search = value) }
    }

    fun onSearchSubmit() = load()

    fun load() {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            val state = _uiState.value
            when (val result = repo.list(status = state.statusFilter, search = state.search.ifBlank { null })) {
                is Outcome.Success -> _uiState.update { it.copy(isLoading = false, licenses = result.data) }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun select(license: LicenseAdminList200ResponseInner?) {
        _uiState.update { it.copy(selected = license, actionError = null, actionMessage = null) }
    }

    fun issue(body: LicenseAdminIssueRequest, onDone: (Boolean) -> Unit) = runAction {
        val outcome = repo.issue(body)
        finishAction(outcome.toUnitMessage("Licenca izdata."), onDone)
    }

    fun send(id: Int, to: String?, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.send(id, to).let { if (it is Outcome.Success) Outcome.Success("Licenca poslata.") else it as Outcome.Failure }, onDone)
    }

    fun revoke(id: Int, reason: String?, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.revoke(id, reason).toUnitMessage("Licenca opozvana."), onDone)
    }

    fun deactivate(id: Int, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.deactivate(id).toUnitMessage("Licenca deaktivirana."), onDone)
    }

    fun reactivate(id: Int, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.reactivate(id).toUnitMessage("Licenca reaktivirana."), onDone)
    }

    fun extend(id: Int, addDays: Int?, expiresAt: OffsetDateTime?, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.extend(id, addDays, expiresAt).toUnitMessage("Licenca produžena."), onDone)
    }

    fun upgrade(id: Int, body: LicenseAdminIssueRequest, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.upgrade(id, body).toUnitMessage("Licenca nadograđena."), onDone)
    }

    private fun runAction(block: suspend () -> Unit) {
        _uiState.update { it.copy(actionInProgress = true, actionError = null, actionMessage = null) }
        viewModelScope.launch { block() }
    }

    private fun finishAction(outcome: Outcome<String>, onDone: (Boolean) -> Unit) {
        when (outcome) {
            is Outcome.Success -> {
                _uiState.update { it.copy(actionInProgress = false, actionMessage = outcome.data, selected = null) }
                load()
                onDone(true)
            }
            is Outcome.Failure -> {
                _uiState.update { it.copy(actionInProgress = false, actionError = outcome.message) }
                onDone(false)
            }
        }
    }

    private fun <T> Outcome<T>.toUnitMessage(message: String): Outcome<String> = when (this) {
        is Outcome.Success -> Outcome.Success(message)
        is Outcome.Failure -> this
    }
}
