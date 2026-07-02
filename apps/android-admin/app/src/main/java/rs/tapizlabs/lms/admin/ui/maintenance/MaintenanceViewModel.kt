package rs.tapizlabs.lms.admin.ui.maintenance

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.MaintenanceRepository
import javax.inject.Inject

data class MaintenanceUiState(
    val isLoading: Boolean = true,
    val isActive: Boolean = false,
    val expiresAt: Int? = null,
    val error: String? = null,
    val actionInProgress: Boolean = false,
)

@HiltViewModel
class MaintenanceViewModel @Inject constructor(
    private val repo: MaintenanceRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(MaintenanceUiState())
    val uiState: StateFlow<MaintenanceUiState> = _uiState.asStateFlow()

    init { refresh() }

    fun refresh() {
        _uiState.update { it.copy(isLoading = true, error = null) }
        viewModelScope.launch {
            when (val result = repo.status()) {
                is Outcome.Success -> _uiState.update {
                    it.copy(isLoading = false, isActive = result.data.isActive, expiresAt = result.data.expiresAt)
                }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun start(durationMinutes: Int) {
        _uiState.update { it.copy(actionInProgress = true, error = null) }
        viewModelScope.launch {
            when (val result = repo.start(durationMinutes)) {
                is Outcome.Success -> _uiState.update {
                    it.copy(actionInProgress = false, isActive = result.data.isActive, expiresAt = result.data.expiresAt)
                }
                is Outcome.Failure -> _uiState.update { it.copy(actionInProgress = false, error = result.message) }
            }
        }
    }

    fun stop() {
        _uiState.update { it.copy(actionInProgress = true, error = null) }
        viewModelScope.launch {
            when (val result = repo.stop()) {
                is Outcome.Success -> _uiState.update { it.copy(actionInProgress = false, isActive = false, expiresAt = null) }
                is Outcome.Failure -> _uiState.update { it.copy(actionInProgress = false, error = result.message) }
            }
        }
    }
}
