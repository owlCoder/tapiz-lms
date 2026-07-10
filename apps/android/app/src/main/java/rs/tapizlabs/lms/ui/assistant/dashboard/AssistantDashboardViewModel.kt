package rs.tapizlabs.lms.ui.assistant.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.JwtClaims
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.local.TokenStore
import rs.tapizlabs.lms.data.model.ActivityLogEntry
import rs.tapizlabs.lms.data.model.FeatureKeys
import rs.tapizlabs.lms.data.model.SubjectReport
import rs.tapizlabs.lms.data.repository.ActivityLogRepository
import rs.tapizlabs.lms.data.repository.AssistantReportRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.data.repository.Entitlements
import rs.tapizlabs.lms.data.repository.EntitlementsRepository
import javax.inject.Inject

data class DashboardKpis(
    val totalStudents: Int? = null,
    val activeSubjCount: Int = 0,
    val inactiveSubjCount: Int = 0,
    val weeklyAvg: Int? = null,
    val monthlyAvg: Int? = null,
    val uniqueAtRiskCount: Int = 0,
    val studentsSpark: List<Float> = emptyList(),
    val subjectsSpark: List<Float> = emptyList(),
    val attendanceSpark: List<Float> = emptyList(),
    val riskSpark: List<Float> = emptyList(),
)

data class AssistantDashboardUiState(
    val loading: Boolean = true,
    val error: String? = null,
    val analyticsLocked: Boolean = false,
    val entitlements: Entitlements = Entitlements.STARTER,
    val universityName: String? = null,
    val facultyName: String? = null,
    val kpis: DashboardKpis = DashboardKpis(),
    val weeklyReports: List<SubjectReport> = emptyList(),
    val monthlyReports: List<SubjectReport> = emptyList(),
    val sessionTypeTab: Int = 0,
    val subjectsPage: Int = 1,
    val monthlyPage: Int = 1,
    val activityEntries: List<ActivityLogEntry> = emptyList(),
    val activityPage: Int = 1,
    val activityTotalPages: Int = 1,
    val activityLoading: Boolean = true,
)

/**
 * Composes the dashboard-wide data the web's `useAssistantDashboardData()` hook
 * assembles: license/entitlements, weekly/monthly attendance reports, and the
 * derived KPI/sparkline/at-risk views. Deliberately separate from
 * [AssistantSubjectsViewModel] (subjects list/QR-overlay/live-sessions concerns) —
 * this VM only reads, never mutates.
 */
@HiltViewModel
class AssistantDashboardViewModel @Inject constructor(
    private val reportRepo: AssistantReportRepository,
    private val activityRepo: ActivityLogRepository,
    private val entitlementsRepo: EntitlementsRepository,
    private val subjectsRepo: AssistantSubjectsRepository,
    private val tokenStore: TokenStore,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantDashboardUiState())
    val state: StateFlow<AssistantDashboardUiState> = _state.asStateFlow()

    init {
        load()
        loadActivity(1)
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            val entitlements = (entitlementsRepo.entitlements() as? Outcome.Success)?.data ?: Entitlements.STARTER

            val weeklyDeferred = async { reportRepo.weekly() }
            val monthlyDeferred = async { reportRepo.monthly() }
            val studentsDeferred = async { subjectsRepo.registeredStudentsCount() }
            val activeDeferred = async { subjectsRepo.subjects(archived = false) }
            val inactiveDeferred = async { subjectsRepo.subjects(archived = true) }

            val weeklyOutcome = weeklyDeferred.await()
            val monthlyOutcome = monthlyDeferred.await()
            val studentsOutcome = studentsDeferred.await()
            val activeOutcome = activeDeferred.await()
            val inactiveOutcome = inactiveDeferred.await()
            // Same source as web's AuthContext: universityName/facultyName are JWT
            // claims set at login/token-refresh time, decoded locally — no extra
            // network round trip (mirrors EntitlementsRepository's own JwtClaims use).
            val claims = JwtClaims.decode(tokenStore.current())
            val universityName = claims.universityName
            val facultyName = claims.facultyName

            // A locked 'analytics' feature surfaces as a 403 on either report call —
            // matches the existing DashboardOverview.locked pattern in
            // AssistantSubjectsViewModel.loadOverview. Gate visually even though the
            // report endpoints aren't server-gated themselves, for plan-tier consistency
            // with the existing Pregled section.
            val locked = !entitlements.hasFeature(FeatureKeys.ANALYTICS)
            if (locked) {
                _state.update {
                    it.copy(
                        loading = false,
                        analyticsLocked = true,
                        entitlements = entitlements,
                        universityName = universityName,
                        facultyName = facultyName,
                    )
                }
                return@launch
            }

            if (weeklyOutcome is Outcome.Failure && weeklyOutcome.isFeatureLocked) {
                _state.update {
                    it.copy(
                        loading = false,
                        analyticsLocked = true,
                        entitlements = entitlements,
                        universityName = universityName,
                        facultyName = facultyName,
                    )
                }
                return@launch
            }

            val weekly = (weeklyOutcome as? Outcome.Success)?.data?.reports.orEmpty()
            val monthly = (monthlyOutcome as? Outcome.Success)?.data?.reports.orEmpty()
            val totalStudents = (studentsOutcome as? Outcome.Success)?.data
            val activeSubjects = (activeOutcome as? Outcome.Success)?.data.orEmpty()
            val inactiveSubjects = (inactiveOutcome as? Outcome.Success)?.data.orEmpty()

            val firstError = listOf(weeklyOutcome, monthlyOutcome, studentsOutcome, activeOutcome, inactiveOutcome)
                .filterIsInstance<Outcome.Failure>()
                .firstOrNull()

            _state.update {
                it.copy(
                    loading = false,
                    error = firstError?.message,
                    analyticsLocked = false,
                    entitlements = entitlements,
                    universityName = universityName,
                    facultyName = facultyName,
                    weeklyReports = weekly,
                    monthlyReports = monthly,
                    kpis = buildKpis(
                        totalStudents = totalStudents,
                        activeSubjCount = activeSubjects.size,
                        inactiveSubjCount = inactiveSubjects.size,
                        weekly = weekly,
                        monthly = monthly,
                    ),
                )
            }
        }
    }

    fun setSessionTypeTab(tab: Int) = _state.update { it.copy(sessionTypeTab = tab, subjectsPage = 1) }
    fun setSubjectsPage(page: Int) = _state.update { it.copy(subjectsPage = page) }
    fun setMonthlyPage(page: Int) = _state.update { it.copy(monthlyPage = page) }

    fun loadActivity(page: Int) {
        _state.update { it.copy(activityLoading = true) }
        viewModelScope.launch {
            when (val r = activityRepo.my(days = 7, page = page, limit = 5)) {
                is Outcome.Success -> _state.update {
                    it.copy(
                        activityLoading = false,
                        activityEntries = r.data.data,
                        activityPage = r.data.page,
                        activityTotalPages = r.data.totalPages.coerceAtLeast(1),
                    )
                }
                is Outcome.Failure -> _state.update { it.copy(activityLoading = false) }
            }
        }
    }

    fun setActivityPage(page: Int) = loadActivity(page)

    /**
     * Derives KPI values + sparklines exactly as web's `buildKpiSparks`/view-model:
     * students spark = [0, total] (a simple rise, no real history exists); subjects
     * spark = a flat line of the active count repeated (no real history); attendance
     * spark = each week's per-subject avgAttendancePct plotted in sequence (reused as
     * a pseudo-timeseries, matching web's actual behavior, not a true weekly trend);
     * risk spark = each month's per-subject at-risk count in sequence.
     */
    private fun buildKpis(
        totalStudents: Int?,
        activeSubjCount: Int,
        inactiveSubjCount: Int,
        weekly: List<SubjectReport>,
        monthly: List<SubjectReport>,
    ): DashboardKpis {
        val weeklyAvg = if (weekly.isNotEmpty()) weekly.sumOf { it.avgAttendancePct } / weekly.size else null
        val monthlyAvg = if (monthly.isNotEmpty()) monthly.sumOf { it.avgAttendancePct } / monthly.size else null
        val uniqueAtRiskCount = monthly.flatMap { it.studentsAtRisk.map { s -> s.studentId } }.toSet().size

        return DashboardKpis(
            totalStudents = totalStudents,
            activeSubjCount = activeSubjCount,
            inactiveSubjCount = inactiveSubjCount,
            weeklyAvg = weeklyAvg,
            monthlyAvg = monthlyAvg,
            uniqueAtRiskCount = uniqueAtRiskCount,
            studentsSpark = listOf(0f, (totalStudents ?: 0).toFloat()),
            subjectsSpark = List(9) { activeSubjCount.toFloat() },
            attendanceSpark = weekly.map { it.avgAttendancePct.toFloat() / 100f },
            riskSpark = monthly.map { it.studentsAtRisk.size.toFloat() },
        )
    }
}
