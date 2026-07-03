package rs.tapizlabs.lms.ui.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.AttachmentDownloader
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.Material
import rs.tapizlabs.lms.data.model.MaterialAttachment
import rs.tapizlabs.lms.data.model.MyAttendanceResponse
import rs.tapizlabs.lms.data.model.OfficeHoursSlot
import rs.tapizlabs.lms.data.model.PostAttachment
import rs.tapizlabs.lms.data.model.PostSummary
import rs.tapizlabs.lms.data.model.QuizSummary
import rs.tapizlabs.lms.data.model.StudentFormSummary
import rs.tapizlabs.lms.data.repository.FormRepository
import rs.tapizlabs.lms.data.repository.OfficeHoursRepository
import rs.tapizlabs.lms.data.repository.PostRepository
import rs.tapizlabs.lms.data.repository.QuizRepository
import rs.tapizlabs.lms.data.repository.StudentRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

/**
 * A subject session joined with this student's attendance: shows the session
 * type and, when the student was checked in, the exact date/time it was recorded
 * (`recordedAt`). Without this join the Termini list could only show fictional
 * placeholders — the real evidence is in the attendance records.
 */
data class SessionRow(
    val sessionId: Int,
    val sessionNumber: Int,
    val sessionType: String?,
    val attended: Boolean,
    /** ISO timestamp the student was recorded for this session, if attended. */
    val recordedAt: String?,
)

/**
 * A selectable attendance-status facet for the Termini list (multi-select).
 * `label` is resolved at the call site from [rs.tapizlabs.lms.ui.i18n.LocalStrings]
 * (attendancePresent / attendanceAbsent) since enums can't hold a composable value.
 */
enum class TerminStatus { Present, Absent }

data class SubjectDetailUiState(
    val loading: Boolean = true,
    /** Subject metadata shown under the title (code · academic year · smer). */
    val subtitle: String = "",
    val materials: List<Material> = emptyList(),
    val sessions: List<SessionRow> = emptyList(),
    val attendance: MyAttendanceResponse? = null,
    val error: String? = null,
    /** Attachment ids currently downloading, for per-row spinners. */
    val downloading: Set<Int> = emptySet(),
    /** One-shot user message (download done / failed); cleared after shown. */
    val message: String? = null,
    // Office hours.
    val slots: List<OfficeHoursSlot> = emptyList(),
    val bookedSlotIds: Set<Int> = emptySet(),
    val bookingSlotIds: Set<Int> = emptySet(),  // in-flight book/cancel, for spinners
    // Quizzes.
    val quizzes: List<QuizSummary> = emptyList(),
    // Posts (subject announcements).
    val posts: List<PostSummary> = emptyList(),
    // Open, subject-linked forms.
    val forms: List<StudentFormSummary> = emptyList(),
    // Termini filters (multi-select: empty set = no constraint).
    /** Selected session types; empty = all types. */
    val typeFilters: Set<String> = emptySet(),
    /** Selected attendance statuses; empty = all statuses. */
    val statusFilters: Set<TerminStatus> = emptySet(),
    /** Free-text query over Termini (matches type or date). */
    val terminQuery: String = "",
) {
    /** Distinct session types present in the list, for the filter chips. */
    val sessionTypes: List<String>
        get() = sessions.mapNotNull { it.sessionType?.takeIf(String::isNotBlank) }.distinct()

    /** Sessions after applying the active type + status + text filters. */
    val filteredSessions: List<SessionRow>
        get() {
            val q = terminQuery.trim().lowercase()
            return sessions.filter { s ->
                (typeFilters.isEmpty() || s.sessionType in typeFilters) &&
                    (statusFilters.isEmpty() ||
                        (s.attended && TerminStatus.Present in statusFilters) ||
                        (!s.attended && TerminStatus.Absent in statusFilters)) &&
                    (q.isEmpty() ||
                        s.sessionType?.lowercase()?.contains(q) == true ||
                        rs.tapizlabs.lms.core.DateFormat.dateTime(s.recordedAt).lowercase().contains(q) ||
                        "#${s.sessionNumber}".contains(q))
            }
        }

    /**
     * Filtered Termini grouped by recorded month (newest first), for a vertical
     * timeline with sticky month headers — makes a long list (e.g. 75 entries)
     * scannable with far less scrolling than per-day grouping.
     */
    val sessionsByMonth: List<Pair<String, List<SessionRow>>>
        get() = filteredSessions
            .sortedByDescending { it.recordedAt ?: "" }
            .groupBy { monthKey(it.recordedAt) }
            .toList()
            .sortedByDescending { (_, rows) -> rows.firstOrNull()?.recordedAt ?: "" }
            .map { (key, rows) -> monthLabel(key) to rows }
}

/** "2026-06" sort key from an ISO timestamp; "0000-00" when missing. */
private fun monthKey(iso: String?): String = iso?.take(7) ?: "0000-00"

/** "jun 2026" from a "yyyy-MM" key. */
private fun monthLabel(key: String): String {
    val strings = CurrentStrings.value
    val parts = key.split("-")
    if (parts.size != 2) return strings.noDateLabel
    val m = parts[1].toIntOrNull() ?: return strings.noDateLabel
    val name = strings.monthsFull.getOrNull(m - 1) ?: return strings.noDateLabel
    return "$name ${parts[0]}"
}

@HiltViewModel
class SubjectDetailViewModel @Inject constructor(
    private val repo: StudentRepository,
    private val officeHoursRepo: OfficeHoursRepository,
    private val quizRepo: QuizRepository,
    private val postRepo: PostRepository,
    private val formRepo: FormRepository,
    private val downloader: AttachmentDownloader,
) : ViewModel() {

    private var currentSubjectId: Int = 0

    private val _state = MutableStateFlow(SubjectDetailUiState())
    val state: StateFlow<SubjectDetailUiState> = _state.asStateFlow()

    fun consumeMessage() = _state.update { it.copy(message = null) }

    /** Download an attachment, then open it in an external viewer. */
    fun downloadAttachment(att: MaterialAttachment) {
        if (att.id in _state.value.downloading) return
        _state.update { it.copy(downloading = it.downloading + att.id) }
        viewModelScope.launch {
            val msg = when (val r = repo.downloadAttachment(att.id)) {
                is Outcome.Success -> {
                    val file = downloader.save(att.fileName, r.data)
                    when {
                        file == null -> CurrentStrings.value.errorSavingFile
                        !downloader.open(file, att.mimeType) -> CurrentStrings.value.errorNoAppToOpenSaved
                        else -> null
                    }
                }
                is Outcome.Failure -> r.message
            }
            _state.update { it.copy(downloading = it.downloading - att.id, message = msg) }
        }
    }

    /** Resolve a post attachment's signed URL and open it in an external viewer. */
    fun openPostAttachment(att: PostAttachment) {
        if (att.id in _state.value.downloading) return
        _state.update { it.copy(downloading = it.downloading + att.id) }
        viewModelScope.launch {
            val msg = when (val r = postRepo.attachmentUrl(att.id)) {
                is Outcome.Success ->
                    if (downloader.openUrl(r.data)) null
                    else CurrentStrings.value.errorNoAppToOpenAttachment
                is Outcome.Failure -> r.message
            }
            _state.update { it.copy(downloading = it.downloading - att.id, message = msg) }
        }
    }

    fun load(subjectId: Int) {
        currentSubjectId = subjectId
        // Reset filters so they don't carry over from a previously viewed subject.
        _state.update { it.copy(loading = true, error = null, typeFilters = emptySet(), statusFilters = emptySet(), terminQuery = "") }
        viewModelScope.launch {
            // Resolve subject metadata (academic year, smer) from the cached
            // enrolled list so the header can show it under the name.
            (repo.enrolledSubjects() as? Outcome.Success)?.data
                ?.firstOrNull { it.id == subjectId }
                ?.let { subj ->
                    val subtitle = listOfNotNull(
                        subj.code.ifBlank { null },
                        subj.academicYear.ifBlank { null },
                        subj.smer.ifBlank { null },
                    ).joinToString(" · ")
                    _state.update { it.copy(subtitle = subtitle) }
                }
            when (val m = repo.materials(subjectId)) {
                is Outcome.Success -> _state.update { it.copy(materials = m.data) }
                is Outcome.Failure -> _state.update { it.copy(error = m.message) }
            }
            // Load attendance first so each session row can show the real
            // date/time the student was recorded (recordedAt), not a placeholder.
            val attendance = (repo.attendance(subjectId) as? Outcome.Success)?.data
            attendance?.let { a -> _state.update { it.copy(attendance = a) } }
            val recordedBySession = attendance?.attendances
                ?.mapNotNull { rec -> rec.session?.id?.let { it to rec.recordedAt } }
                ?.toMap().orEmpty()
            (repo.sessions(subjectId) as? Outcome.Success)?.let { s ->
                val rows = s.data.map { session ->
                    SessionRow(
                        sessionId = session.id,
                        sessionNumber = session.sessionNumber,
                        sessionType = session.sessionType,
                        attended = session.id in recordedBySession,
                        recordedAt = recordedBySession[session.id] ?: session.createdAt,
                    )
                }
                _state.update { it.copy(sessions = rows) }
            }
            loadOfficeHours(subjectId)
            (quizRepo.quizzes(subjectId) as? Outcome.Success)?.let { q ->
                _state.update { it.copy(quizzes = q.data) }
            }
            (postRepo.posts(subjectId) as? Outcome.Success)?.let { p ->
                _state.update { it.copy(posts = p.data) }
            }
            (formRepo.openForms(subjectId) as? Outcome.Success)?.let { f ->
                _state.update { it.copy(forms = f.data) }
            }
            _state.update { it.copy(loading = false) }
        }
    }

    /** Re-fetch the subject's open forms (e.g. after submitting one) to refresh badges. */
    fun refreshForms() {
        viewModelScope.launch {
            (formRepo.openForms(currentSubjectId) as? Outcome.Success)?.let { f ->
                _state.update { it.copy(forms = f.data) }
            }
        }
    }

    /** Toggle a session-type facet (multi-select). */
    fun toggleTypeFilter(type: String) = _state.update {
        it.copy(typeFilters = it.typeFilters.toggle(type))
    }

    /** Toggle an attendance-status facet (multi-select). */
    fun toggleStatusFilter(status: TerminStatus) = _state.update {
        it.copy(statusFilters = it.statusFilters.toggle(status))
    }

    /** Clear all Termini filters (type + status). */
    fun clearTerminFilters() = _state.update { it.copy(typeFilters = emptySet(), statusFilters = emptySet()) }

    private fun <T> Set<T>.toggle(item: T): Set<T> = if (item in this) this - item else this + item

    /** Free-text Termini search (type / date / #number). */
    fun setTerminQuery(q: String) = _state.update { it.copy(terminQuery = q) }

    private suspend fun loadOfficeHours(subjectId: Int) {
        val slots = (officeHoursRepo.slots(subjectId) as? Outcome.Success)?.data ?: emptyList()
        val booked = (officeHoursRepo.myBookings() as? Outcome.Success)?.data
            ?.filter { it.status == "confirmed" }?.map { it.slotId }?.toSet() ?: emptySet()
        _state.update { it.copy(slots = slots, bookedSlotIds = booked) }
    }

    /** Book or cancel a consultation slot, then refresh office-hours state. */
    fun toggleBooking(slot: OfficeHoursSlot) {
        if (slot.id in _state.value.bookingSlotIds) return
        val isBooked = slot.id in _state.value.bookedSlotIds
        _state.update { it.copy(bookingSlotIds = it.bookingSlotIds + slot.id) }
        viewModelScope.launch {
            val r = if (isBooked) officeHoursRepo.cancel(slot.id) else officeHoursRepo.book(slot.id, "")
            val msg = when {
                r is Outcome.Failure -> r.message
                isBooked -> CurrentStrings.value.officeHoursBookingCancelledToast
                else -> CurrentStrings.value.officeHoursBookingSuccessToast
            }
            if (r is Outcome.Success) loadOfficeHours(currentSubjectId)
            _state.update { it.copy(bookingSlotIds = it.bookingSlotIds - slot.id, message = msg) }
        }
    }
}
