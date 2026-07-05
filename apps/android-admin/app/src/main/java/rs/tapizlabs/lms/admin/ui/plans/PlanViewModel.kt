package rs.tapizlabs.lms.admin.ui.plans

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.PlanRepository
import rs.tapizlms.sdk.generated.models.PlanAdminCreateRequest
import rs.tapizlms.sdk.generated.models.PlanAdminList200ResponseInner
import rs.tapizlms.sdk.generated.models.PlanAdminUpdateRequest
import javax.inject.Inject

/** Known feature keys (mirrors `apps/api/src/Domain/plan/planCatalog.ts`'s `FEATURE_KEYS`). */
val PLAN_FEATURE_KEYS = listOf(
    "qr_attendance",
    "score_sheets",
    "pdf_export",
    "two_fa",
    "materials",
    "posts",
    "notifications",
    "analytics",
    "quizzes",
    "practical_activities",
    "forms",
    "csv_export",
    "documents",
    "absence_reports",
    "admin_panel",
    "sso",
    "sla",
)

data class PlanListUiState(
    val isLoading: Boolean = false,
    val refreshing: Boolean = false,
    val plans: List<PlanAdminList200ResponseInner> = emptyList(),
    val error: String? = null,
    val editing: PlanAdminList200ResponseInner? = null,
    val showCreate: Boolean = false,
    val saveInProgress: Boolean = false,
    val saveError: String? = null,
)

@HiltViewModel
class PlanViewModel @Inject constructor(
    private val repo: PlanRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(PlanListUiState())
    val uiState: StateFlow<PlanListUiState> = _uiState.asStateFlow()

    init {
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
        when (val result = repo.list()) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, plans = result.data.sortedBy { p -> p.sortOrder }) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-populated list. */
    private fun reloadQuietly() {
        if (_uiState.value.plans.isEmpty()) load() else refresh()
    }

    fun startCreate() = _uiState.update { it.copy(showCreate = true, editing = null, saveError = null) }
    fun startEdit(plan: PlanAdminList200ResponseInner) = _uiState.update { it.copy(editing = plan, showCreate = false, saveError = null) }
    fun dismissForm() = _uiState.update { it.copy(showCreate = false, editing = null, saveError = null) }

    fun create(body: PlanAdminCreateRequest) {
        _uiState.update { it.copy(saveInProgress = true, saveError = null) }
        viewModelScope.launch {
            when (val result = repo.create(body)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(saveInProgress = false, showCreate = false) }
                    reloadQuietly()
                }
                is Outcome.Failure -> _uiState.update { it.copy(saveInProgress = false, saveError = result.message) }
            }
        }
    }

    fun update(id: Int, body: PlanAdminUpdateRequest) {
        _uiState.update { it.copy(saveInProgress = true, saveError = null) }
        viewModelScope.launch {
            when (val result = repo.update(id, body)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(saveInProgress = false, editing = null) }
                    reloadQuietly()
                }
                is Outcome.Failure -> _uiState.update { it.copy(saveInProgress = false, saveError = result.message) }
            }
        }
    }
}
