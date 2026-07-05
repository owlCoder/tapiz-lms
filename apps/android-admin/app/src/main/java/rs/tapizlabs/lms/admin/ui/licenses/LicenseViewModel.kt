package rs.tapizlabs.lms.admin.ui.licenses

import androidx.annotation.StringRes
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.LicenseRepository
import rs.tapizlms.sdk.generated.apis.LicenseAdminApi
import rs.tapizlms.sdk.generated.models.LicenseAdminIssueRequest
import rs.tapizlms.sdk.generated.models.LicenseAdminList200ResponseInner
import java.time.OffsetDateTime
import javax.inject.Inject

data class LicenseListUiState(
    val isLoading: Boolean = false,
    val refreshing: Boolean = false,
    val licenses: List<LicenseAdminList200ResponseInner> = emptyList(),
    val statusFilter: LicenseAdminApi.StatusLicenseAdminList? = null,
    val search: String = "",
    val error: String? = null,
    val selected: LicenseAdminList200ResponseInner? = null,
    val actionInProgress: Boolean = false,
    val actionError: String? = null,
    @StringRes val actionMessageRes: Int? = null,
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
        viewModelScope.launch { fetch() }
    }

    /** Pull-to-refresh — keeps the existing list visible, shows only the spinner. */
    fun refresh() {
        _uiState.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        val state = _uiState.value
        when (val result = repo.list(status = state.statusFilter, search = state.search.ifBlank { null })) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, licenses = result.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-populated list. */
    private fun reloadQuietly() {
        if (_uiState.value.licenses.isEmpty()) load() else refresh()
    }

    fun select(license: LicenseAdminList200ResponseInner?) {
        _uiState.update { it.copy(selected = license, actionError = null, actionMessageRes = null) }
    }

    fun issue(body: LicenseAdminIssueRequest, onDone: (Boolean) -> Unit) = runAction {
        val outcome = repo.issue(body)
        finishAction(outcome.toUnitMessage(R.string.licenses_msg_issued), onDone)
    }

    fun send(id: Int, to: String?, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.send(id, to).toUnitMessage(R.string.licenses_msg_sent), onDone)
    }

    fun revoke(id: Int, reason: String?, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.revoke(id, reason).toUnitMessage(R.string.licenses_msg_revoked), onDone)
    }

    fun deactivate(id: Int, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.deactivate(id).toUnitMessage(R.string.licenses_msg_deactivated), onDone)
    }

    fun reactivate(id: Int, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.reactivate(id).toUnitMessage(R.string.licenses_msg_reactivated), onDone)
    }

    fun extend(id: Int, addDays: Int?, expiresAt: OffsetDateTime?, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.extend(id, addDays, expiresAt).toUnitMessage(R.string.licenses_msg_extended), onDone)
    }

    fun upgrade(id: Int, body: LicenseAdminIssueRequest, onDone: (Boolean) -> Unit) = runAction {
        finishAction(repo.upgrade(id, body).toUnitMessage(R.string.licenses_msg_upgraded), onDone)
    }

    private fun runAction(block: suspend () -> Unit) {
        _uiState.update { it.copy(actionInProgress = true, actionError = null, actionMessageRes = null) }
        viewModelScope.launch { block() }
    }

    private fun finishAction(outcome: Outcome<Int>, onDone: (Boolean) -> Unit) {
        when (outcome) {
            is Outcome.Success -> {
                _uiState.update { it.copy(actionInProgress = false, actionMessageRes = outcome.data, selected = null) }
                reloadQuietly()
                onDone(true)
            }
            is Outcome.Failure -> {
                _uiState.update { it.copy(actionInProgress = false, actionError = outcome.message) }
                onDone(false)
            }
        }
    }

    private fun <T> Outcome<T>.toUnitMessage(@StringRes messageRes: Int): Outcome<Int> = when (this) {
        is Outcome.Success -> Outcome.Success(messageRes)
        is Outcome.Failure -> this
    }
}
