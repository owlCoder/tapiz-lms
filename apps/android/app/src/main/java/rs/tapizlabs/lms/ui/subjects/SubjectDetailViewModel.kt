package rs.tapizlabs.lms.ui.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.async
import kotlinx.coroutines.Job
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import rs.tapizlabs.lms.core.AttachmentDownloader
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.Material
import rs.tapizlabs.lms.data.model.MaterialAttachment
import rs.tapizlabs.lms.data.model.MyAttendanceResponse
import rs.tapizlabs.lms.data.model.Session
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

/** Join realizations by term so another assistant/day never creates a false absence. */
internal fun attendanceTermRows(sessions: List<Session>, attendance: MyAttendanceResponse?): List<SessionRow> {
    val recorded = attendance?.attendances.orEmpty().mapNotNull { record ->
        record.session?.let { (it.sessionType to it.sessionNumber) to record.recordedAt }
    }.groupBy({ it.first }, { it.second })
    return sessions.groupBy { it.sessionType to it.sessionNumber }.map { (term, realizations) ->
        val session = realizations.first()
        SessionRow(
            session.id, session.sessionNumber, session.sessionType, term in recorded,
            recorded[term]?.filterNotNull()?.maxOrNull() ?: realizations.mapNotNull { it.createdAt }.minOrNull(),
        )
    }
}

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
    private var loadJob: Job? = null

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
        loadJob?.cancel()
        currentSubjectId = subjectId
        _state.value = SubjectDetailUiState()
        loadJob = viewModelScope.launch {
            // Independent cached reads share the same four-request bound as Home. Resolve them
            // together so one slow optional tab doesn't create a chain of network round trips.
            val limit = Semaphore(4)
            val subjects = async { limit.withPermit { repo.enrolledSubjects() } }
            val materials = async { limit.withPermit { repo.materials(subjectId) } }
            val attendance = async { limit.withPermit { repo.attendance(subjectId) } }
            val sessions = async { limit.withPermit { repo.sessions(subjectId) } }
            val slots = async { limit.withPermit { officeHoursRepo.slots(subjectId) } }
            val bookings = async { limit.withPermit { officeHoursRepo.myBookings() } }
            val quizzes = async { limit.withPermit { quizRepo.quizzes(subjectId) } }
            val posts = async { limit.withPermit { postRepo.posts(subjectId) } }
            val forms = async { limit.withPermit { formRepo.openForms(subjectId) } }
            val subject = (subjects.await() as? Outcome.Success)?.data?.firstOrNull { it.id == subjectId }
            val materialResult = materials.await()
            val attendanceData = (attendance.await() as? Outcome.Success)?.data
            val rows = attendanceTermRows((sessions.await() as? Outcome.Success)?.data.orEmpty(), attendanceData)
            val slotData = (slots.await() as? Outcome.Success)?.data.orEmpty()
            val bookedIds = (bookings.await() as? Outcome.Success)?.data.orEmpty().filter { it.status == "confirmed" }.map { it.slotId }.toSet()
            val quizData = (quizzes.await() as? Outcome.Success)?.data.orEmpty()
            val postData = (posts.await() as? Outcome.Success)?.data.orEmpty()
            val formData = (forms.await() as? Outcome.Success)?.data.orEmpty()
            _state.update { it.copy(
                loading = false,
                subtitle = subject?.let { listOf(it.code, it.academicYear, it.smer).filter(String::isNotBlank).joinToString(" · ") }.orEmpty(),
                materials = (materialResult as? Outcome.Success)?.data.orEmpty(),
                error = (materialResult as? Outcome.Failure)?.message,
                attendance = attendanceData, sessions = rows, slots = slotData, bookedSlotIds = bookedIds,
                quizzes = quizData, posts = postData, forms = formData,
            ) }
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
