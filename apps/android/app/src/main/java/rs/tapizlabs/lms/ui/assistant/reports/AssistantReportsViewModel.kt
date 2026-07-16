package rs.tapizlabs.lms.ui.assistant.reports

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.SubjectReport
import rs.tapizlabs.lms.data.repository.AssistantReportRepository
import javax.inject.Inject

/** Which aggregation window the report list is showing. */
enum class ReportPeriod { WEEKLY, MONTHLY }

data class AssistantReportsUiState(
    val period: ReportPeriod = ReportPeriod.WEEKLY,
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val error: String? = null,
    val reports: List<SubjectReport> = emptyList(),
    /** Subjects auto-expanded on load when they have at-risk students, or toggled by the user. */
    val expandedSubjectIds: Set<Int> = emptySet(),
) {
    val totalAtRisk: Int get() = reports.sumOf { it.studentsAtRisk.size }
}

/**
 * Backs [AssistantReportsScreen] — weekly/monthly attendance reports across all of an
 * assistant's subjects (mirrors web's `ReportsPage`/`ReportsTab`). Unlike web (manual
 * "generate" trigger), this auto-loads the weekly period on mount to match the rest of
 * this app's list screens (e.g. [rs.tapizlabs.lms.ui.assistant.officehours.AssistantOfficeHoursViewModel]).
 */
@HiltViewModel
class AssistantReportsViewModel @Inject constructor(
    private val repo: AssistantReportRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantReportsUiState())
    val state: StateFlow<AssistantReportsUiState> = _state.asStateFlow()

    init { load() }

    private fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun selectPeriod(period: ReportPeriod) {
        if (_state.value.period == period) return
        _state.update { it.copy(period = period, loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun toggleExpand(subjectId: Int) {
        _state.update { s ->
            val expanded = s.expandedSubjectIds
            s.copy(expandedSubjectIds = if (subjectId in expanded) expanded - subjectId else expanded + subjectId)
        }
    }

    private suspend fun fetch() {
        val reports: List<SubjectReport>
        val error: String?
        when (_state.value.period) {
            ReportPeriod.WEEKLY -> when (val outcome = repo.weekly()) {
                is Outcome.Success -> { reports = outcome.data.reports; error = null }
                is Outcome.Failure -> { reports = emptyList(); error = outcome.message }
            }
            ReportPeriod.MONTHLY -> when (val outcome = repo.monthly()) {
                is Outcome.Success -> { reports = outcome.data.reports; error = null }
                is Outcome.Failure -> { reports = emptyList(); error = outcome.message }
            }
        }
        if (error != null) {
            _state.update { it.copy(loading = false, refreshing = false, error = error) }
        } else {
            _state.update {
                it.copy(
                    loading = false,
                    refreshing = false,
                    error = null,
                    reports = reports,
                    // Auto-expand any subject with at-risk students, mirroring web's ReportsTab.
                    expandedSubjectIds = reports.filter { r -> r.studentsAtRisk.isNotEmpty() }.map { r -> r.subjectId }.toSet(),
                )
            }
        }
    }
}
