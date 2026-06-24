package rs.tapizlms.app.ui.assistant.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.data.model.QrSession
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.data.repository.AssistantAttendanceRepository
import rs.tapizlms.app.data.repository.AssistantSubjectsRepository
import javax.inject.Inject

/** One active subject's turnout, used for the dashboard top-subjects leaderboard. */
data class SubjectTurnout(
    val subject: Subject,
    val present: Int,
    val maxPossible: Int,
) {
    val absent: Int get() = (maxPossible - present).coerceAtLeast(0)
}

/**
 * Aggregated attendance across every active subject — powers the dashboard hero
 * donut + mini stat cards. Summed in the ViewModel from per-subject stats.
 *
 * [locked] is true when the plan doesn't include 'analytics' (the per-subject
 * stats endpoint 403s); the dashboard then shows an upsell instead of charts.
 */
data class DashboardOverview(
    val loading: Boolean = true,
    val locked: Boolean = false,
    val totalStudents: Int = 0,
    val totalSessions: Int = 0,
    val totalAttendances: Int = 0,
    /** Theoretical max attendances = Σ(sessions × students) per subject. */
    val maxPossible: Int = 0,
    val perSubject: List<SubjectTurnout> = emptyList(),
) {
    val present: Int get() = totalAttendances.coerceIn(0, if (maxPossible > 0) maxPossible else totalAttendances)
    val absent: Int get() = (maxPossible - present).coerceAtLeast(0)
    val hasData: Boolean get() = totalSessions > 0
    /** Top subjects by turnout ratio, then by present count — for the leaderboard. */
    val topSubjects: List<SubjectTurnout>
        get() = perSubject
            .filter { it.maxPossible > 0 }
            .sortedByDescending { it.present.toFloat() / it.maxPossible.coerceAtLeast(1) }
            .take(3)
}

data class AssistantSubjectsUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val active: List<Subject> = emptyList(),
    val archived: List<Subject> = emptyList(),
    val error: String? = null,
    // ── Dashboard aggregate stats (graphics hero) ─────────────────────────────
    val overview: DashboardOverview = DashboardOverview(),
    /** Number of subjects with a genuinely live QR session right now. */
    val liveSessionCount: Int = 0,
    // ── "Kreiraj QR" quick-create overlay (dashboard shortcut) ────────────────
    val qrCreateOpen: Boolean = false,
    val qrCreating: Boolean = false,
    /** The freshly-generated QR to display, or null while picking/closed. */
    val createdQr: QrSession? = null,
)

/**
 * The assistant's subjects list (active + archived tabs). Both lists load up
 * front so the tab badges show real counts; the archived list failing is
 * best-effort and never hides the active list.
 */
@HiltViewModel
class AssistantSubjectsViewModel @Inject constructor(
    private val repo: AssistantSubjectsRepository,
    private val attendanceRepo: AssistantAttendanceRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantSubjectsUiState())
    val state: StateFlow<AssistantSubjectsUiState> = _state.asStateFlow()

    init { load() }

    // ── "Kreiraj QR" quick-create (dashboard) ─────────────────────────────────
    fun openQrCreate() = _state.update { it.copy(qrCreateOpen = true, createdQr = null) }
    fun closeQrCreate() = _state.update { it.copy(qrCreateOpen = false, createdQr = null, qrCreating = false) }

    /** Generates a session QR for the chosen subject and shows it in the overlay. */
    fun createQr(subjectId: Int, sessionNumber: Int?, sessionType: String?) {
        _state.update { it.copy(qrCreating = true, error = null) }
        viewModelScope.launch {
            when (val r = attendanceRepo.generateSession(subjectId, sessionNumber, sessionType)) {
                is Outcome.Success -> _state.update { it.copy(qrCreating = false, createdQr = r.data) }
                is Outcome.Failure -> _state.update { it.copy(qrCreating = false, error = r.message) }
            }
        }
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.clearCache()
            fetch()
        }
    }

    private suspend fun fetch() {
        when (val r = repo.subjects(archived = false)) {
            is Outcome.Success -> {
                _state.update { it.copy(loading = false, refreshing = false, active = r.data) }
                loadOverview(r.data)
                loadLiveSessions(r.data)
            }
            is Outcome.Failure -> _state.update {
                it.copy(loading = false, refreshing = false, error = r.message, overview = it.overview.copy(loading = false))
            }
        }
        (repo.subjects(archived = true) as? Outcome.Success)?.let { ok ->
            _state.update { it.copy(archived = ok.data) }
        }
    }

    /**
     * Fans out per-subject `attendance/stats` (gated 'analytics') in parallel and
     * sums them into one [DashboardOverview]. A single 403 means the plan lacks
     * analytics, so the whole overview is marked locked (the endpoint gates as a
     * unit). Other failures are best-effort: that subject just contributes nothing.
     */
    private suspend fun loadOverview(subjects: List<Subject>) {
        if (subjects.isEmpty()) {
            _state.update { it.copy(overview = DashboardOverview(loading = false)) }
            return
        }
        _state.update { it.copy(overview = it.overview.copy(loading = true)) }
        val results = coroutineScope {
            subjects.map { subject -> async { subject to attendanceRepo.stats(subject.id) } }.awaitAll()
        }
        if (results.any { (it.second as? Outcome.Failure)?.isFeatureLocked == true }) {
            _state.update { it.copy(overview = DashboardOverview(loading = false, locked = true)) }
            return
        }
        val turnouts = results.mapNotNull { (subject, outcome) ->
            (outcome as? Outcome.Success)?.data?.let { s ->
                val max = (s.totalSessions * s.totalStudents).coerceAtLeast(0)
                SubjectTurnout(subject = subject, present = s.totalAttendances.coerceAtLeast(0), maxPossible = max)
            }
        }
        val stats = results.mapNotNull { (it.second as? Outcome.Success)?.data }
        _state.update {
            it.copy(
                overview = DashboardOverview(
                    loading = false,
                    locked = false,
                    totalStudents = stats.sumOf { s -> s.totalStudents },
                    totalSessions = stats.sumOf { s -> s.totalSessions },
                    totalAttendances = stats.sumOf { s -> s.totalAttendances },
                    maxPossible = turnouts.sumOf { t -> t.maxPossible },
                    perSubject = turnouts,
                ),
            )
        }
    }

    /** Counts subjects with at least one genuinely live QR session (best-effort). */
    private suspend fun loadLiveSessions(subjects: List<Subject>) {
        if (subjects.isEmpty()) {
            _state.update { it.copy(liveSessionCount = 0) }
            return
        }
        val live = coroutineScope {
            subjects.map { subject ->
                async { (attendanceRepo.activeSessions(subject.id) as? Outcome.Success)?.data?.isNotEmpty() == true }
            }.awaitAll()
        }.count { it }
        _state.update { it.copy(liveSessionCount = live) }
    }
}
