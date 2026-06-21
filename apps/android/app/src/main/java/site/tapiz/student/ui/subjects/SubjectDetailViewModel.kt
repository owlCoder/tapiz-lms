package site.tapiz.student.ui.subjects

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.AttachmentDownloader
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MaterialAttachment
import site.tapiz.student.data.model.MyAttendanceResponse
import site.tapiz.student.data.model.OfficeHoursSlot
import site.tapiz.student.data.model.QuizSummary
import site.tapiz.student.data.repository.OfficeHoursRepository
import site.tapiz.student.data.repository.QuizRepository
import site.tapiz.student.data.repository.StudentRepository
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

/** Attendance-status filter applied to the Termini list. */
enum class TerminFilter { All, Present, Absent }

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
    // Termini filters.
    /** Selected session type, or null for "all types". */
    val typeFilter: String? = null,
    val statusFilter: TerminFilter = TerminFilter.All,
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
                (typeFilter == null || s.sessionType == typeFilter) &&
                    when (statusFilter) {
                        TerminFilter.All -> true
                        TerminFilter.Present -> s.attended
                        TerminFilter.Absent -> !s.attended
                    } &&
                    (q.isEmpty() ||
                        s.sessionType?.lowercase()?.contains(q) == true ||
                        site.tapiz.student.core.DateFormat.dateTime(s.recordedAt).lowercase().contains(q) ||
                        "#${s.sessionNumber}".contains(q))
            }
        }

    /**
     * Filtered Termini grouped by recorded day (newest first), for sticky day
     * headers — makes a long list (e.g. 75 entries) scannable.
     */
    val groupedSessions: List<Pair<String, List<SessionRow>>>
        get() = filteredSessions
            .groupBy { site.tapiz.student.core.DateFormat.date(it.recordedAt).ifBlank { "Bez datuma" } }
            .toList()
            .sortedByDescending { (_, rows) -> rows.firstOrNull()?.recordedAt ?: "" }
}

@HiltViewModel
class SubjectDetailViewModel @Inject constructor(
    private val repo: StudentRepository,
    private val officeHoursRepo: OfficeHoursRepository,
    private val quizRepo: QuizRepository,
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
                        file == null -> "Greška pri čuvanju fajla."
                        !downloader.open(file, att.mimeType) -> "Sačuvano, ali nema aplikacije za otvaranje."
                        else -> null
                    }
                }
                is Outcome.Failure -> r.message
            }
            _state.update { it.copy(downloading = it.downloading - att.id, message = msg) }
        }
    }

    fun load(subjectId: Int) {
        currentSubjectId = subjectId
        // Reset filters so they don't carry over from a previously viewed subject.
        _state.update { it.copy(loading = true, error = null, typeFilter = null, statusFilter = TerminFilter.All, terminQuery = "") }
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
            _state.update { it.copy(loading = false) }
        }
    }

    /** Filter Termini by session type (null clears the type filter). */
    fun setTypeFilter(type: String?) = _state.update { it.copy(typeFilter = type) }

    /** Filter Termini by attendance status. */
    fun setStatusFilter(filter: TerminFilter) = _state.update { it.copy(statusFilter = filter) }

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
                isBooked -> "Prijava otkazana"
                else -> "Uspešno prijavljen"
            }
            if (r is Outcome.Success) loadOfficeHours(currentSubjectId)
            _state.update { it.copy(bookingSlotIds = it.bookingSlotIds - slot.id, message = msg) }
        }
    }
}
