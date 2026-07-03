package rs.tapizlabs.lms.ui.assistant.subjects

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
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.QrSession
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.AssistantAttendanceRepository
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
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

/** A subject paired with its currently-live QR session — for the live-sessions picker. */
data class LiveSession(
    val subject: Subject,
    val qr: QrSession,
)

data class AssistantSubjectsUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val active: List<Subject> = emptyList(),
    val archived: List<Subject> = emptyList(),
    val error: String? = null,
    // ── Dashboard aggregate stats (graphics hero) ─────────────────────────────
    val overview: DashboardOverview = DashboardOverview(),
    /** Subjects with a genuinely live QR session right now (with their QR). */
    val liveSessions: List<LiveSession> = emptyList(),
    /** The live-sessions picker overlay (tap a subject → its QR). */
    val liveSessionsOpen: Boolean = false,
    // ── "Kreiraj QR" quick-create overlay (dashboard shortcut) ────────────────
    val qrCreateOpen: Boolean = false,
    val qrCreating: Boolean = false,
    /** The freshly-generated QR to display, or null while picking/closed. */
    val createdQr: QrSession? = null,
    /** Subject the active [createdQr] belongs to — needed for rotate/close. */
    val createdQrSubjectId: Int? = null,
    /** Subject whose QR is on display, for the QR overlay's title (predmet + godina). */
    val createdQrSubject: Subject? = null,
    /** True when the QR overlay was opened from the live-sessions list, so Back returns there. */
    val qrFromLiveList: Boolean = false,
    val qrBusy: Boolean = false,
    /** One-shot success message surfaced as a toast, then cleared. */
    val message: String? = null,
) {
    /** Number of subjects with a genuinely live QR session right now. */
    val liveSessionCount: Int get() = liveSessions.size
}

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

    fun consumeMessage() = _state.update { it.copy(message = null) }

    // ── "Kreiraj QR" quick-create (dashboard) ─────────────────────────────────
    fun openQrCreate() = _state.update {
        it.copy(qrCreateOpen = true, createdQr = null, createdQrSubjectId = null, createdQrSubject = null, qrFromLiveList = false)
    }
    fun closeQrCreate() = _state.update {
        it.copy(
            qrCreateOpen = false, createdQr = null, createdQrSubjectId = null, createdQrSubject = null,
            qrFromLiveList = false, qrCreating = false, qrBusy = false,
        )
    }

    /**
     * Back from the QR overlay: if it was opened by tapping a live session, return to the
     * live-sessions list instead of dismissing everything; otherwise just close.
     */
    fun backFromQr() {
        if (_state.value.qrFromLiveList) {
            _state.update {
                it.copy(
                    qrCreateOpen = false, createdQr = null, createdQrSubjectId = null, createdQrSubject = null,
                    qrFromLiveList = false, qrBusy = false, liveSessionsOpen = true,
                )
            }
        } else {
            closeQrCreate()
        }
    }

    /** Generates a session QR for the chosen subject and shows it in the overlay. */
    fun createQr(subjectId: Int, sessionNumber: Int?, sessionType: String?) {
        _state.update { it.copy(qrCreating = true, error = null) }
        viewModelScope.launch {
            when (val r = attendanceRepo.generateSession(subjectId, sessionNumber, sessionType)) {
                is Outcome.Success -> _state.update { s ->
                    // Add the new session to the live list right away so the dashboard
                    // count/strip reflect it without waiting for a manual refresh.
                    val subject = s.active.firstOrNull { it.id == subjectId }
                    val nextLive = if (subject != null && s.liveSessions.none { it.qr.sessionId == r.data.sessionId }) {
                        s.liveSessions + LiveSession(subject, r.data)
                    } else {
                        s.liveSessions
                    }
                    s.copy(
                        qrCreating = false,
                        createdQr = r.data,
                        createdQrSubjectId = subjectId,
                        createdQrSubject = subject,
                        liveSessions = nextLive,
                        message = CurrentStrings.value.assistantQrCreatedToast,
                    )
                }
                is Outcome.Failure -> _state.update { it.copy(qrCreating = false, error = r.message) }
            }
        }
    }

    /** Rotates the dashboard quick-create QR (new token, same session). */
    fun rotateQr() {
        val subjectId = _state.value.createdQrSubjectId ?: return
        val sessionId = _state.value.createdQr?.sessionId ?: return
        _state.update { it.copy(qrBusy = true) }
        viewModelScope.launch {
            when (val r = attendanceRepo.rotateSession(subjectId, sessionId)) {
                is Outcome.Success -> _state.update { it.copy(qrBusy = false, createdQr = r.data, message = CurrentStrings.value.assistantQrRotatedShortToast) }
                is Outcome.Failure -> _state.update { it.copy(qrBusy = false, error = r.message) }
            }
        }
    }

    /** Closes (invalidates) the dashboard quick-create QR's session. */
    fun closeQrSession() {
        val subjectId = _state.value.createdQrSubjectId ?: return
        val sessionId = _state.value.createdQr?.sessionId ?: return
        _state.update { it.copy(qrBusy = true) }
        viewModelScope.launch {
            when (val r = attendanceRepo.invalidateSession(subjectId, sessionId)) {
                is Outcome.Success -> {
                    closeQrCreate()
                    // Drop the just-closed session from the live list so the
                    // dashboard count/strip update without a manual refresh.
                    _state.update { s ->
                        s.copy(
                            message = CurrentStrings.value.assistantSessionClosedToast,
                            liveSessions = s.liveSessions.filterNot { it.qr.sessionId == sessionId },
                        )
                    }
                }
                is Outcome.Failure -> _state.update { it.copy(qrBusy = false, error = r.message) }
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
            val semaphore = Semaphore(4)
            subjects.map { subject ->
                async { subject to semaphore.withPermit { attendanceRepo.stats(subject.id) } }
            }.awaitAll()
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

    /**
     * Resolves ALL live QR sessions per subject (best-effort) and flattens them, so a
     * subject running several session types at once (e.g. Predavanja + Auditorne vežbe)
     * shows one row per live session — the dashboard counts and lists each distinctly.
     */
    private suspend fun loadLiveSessions(subjects: List<Subject>) {
        if (subjects.isEmpty()) {
            _state.update { it.copy(liveSessions = emptyList()) }
            return
        }
        val live = coroutineScope {
            val semaphore = Semaphore(4)
            subjects.map { subject ->
                async {
                    (semaphore.withPermit { attendanceRepo.activeSessions(subject.id) } as? Outcome.Success)?.data
                        // Drop sessions whose QR window already elapsed — an expired QR isn't
                        // scannable, so it shouldn't count as a live session (matches the web).
                        ?.filter { rs.tapizlabs.lms.core.DateFormat.isFuture(it.expiresAt) }
                        ?.map { LiveSession(subject, it) }
                        .orEmpty()
                }
            }.awaitAll()
        }.flatten()
        _state.update { it.copy(liveSessions = live) }
    }

    /**
     * Drops any live session whose QR window has elapsed. Called on a ticking clock from the
     * dashboard so an expiring QR disappears from the count/strip/list in real time, without
     * waiting for a manual refresh. No-op (no state churn) when nothing has expired.
     */
    fun pruneExpiredLiveSessions() {
        _state.update { s ->
            val kept = s.liveSessions.filter { rs.tapizlabs.lms.core.DateFormat.isFuture(it.qr.expiresAt) }
            if (kept.size == s.liveSessions.size) s else s.copy(liveSessions = kept)
        }
    }

    // ── Live-sessions picker (dashboard "N aktivnih sesija") ───────────────────
    fun openLiveSessions() = _state.update { it.copy(liveSessionsOpen = true) }
    fun closeLiveSessions() = _state.update { it.copy(liveSessionsOpen = false) }

    /**
     * Opens an existing live session's QR straight in the QR overlay (reusing the
     * "Kreiraj QR" display branch), so a tap on the live-sessions list shows the
     * rotating QR with rotate/close — no navigation into the subject needed.
     */
    fun showLiveSession(session: LiveSession) = _state.update {
        it.copy(
            liveSessionsOpen = false,
            qrCreateOpen = true,
            createdQr = session.qr,
            createdQrSubjectId = session.subject.id,
            createdQrSubject = session.subject,
            qrFromLiveList = true,
        )
    }
}
