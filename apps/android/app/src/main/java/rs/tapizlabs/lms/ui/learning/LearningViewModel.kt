package rs.tapizlabs.lms.ui.learning

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.FlashcardRepository
import rs.tapizlabs.lms.data.repository.LearningRepository
import rs.tapizlabs.lms.data.repository.ScoreRepository
import rs.tapizlabs.lms.data.repository.StudentRepository
import javax.inject.Inject

data class LearningState(
    val mutationDone: Int = 0, val loading: Boolean = true, val busy: Boolean = false, val error: String? = null,
    val calendar: List<AcademicEvent> = emptyList(),
    val subjects: List<Subject> = emptyList(), val subjectId: Int? = null,
    val exams: List<ExamTerm> = emptyList(), val personal: List<StudySet> = emptyList(),
    val published: List<StudySet> = emptyList(), val weeks: List<SyllabusWeek> = emptyList(),
    val team: StudyTeam? = null, val attendance: List<AttendanceSummary> = emptyList(),
    val sheetCounts: Map<Int, Int> = emptyMap(), val conflict: ExamTerm? = null,
    val openSet: StudySet? = null, val openPublished: Boolean = false,
    val cards: List<StudyCard> = emptyList(), val cardsLoading: Boolean = false,
    val sharing: Boolean = false, val shareLoading: Boolean = false, val shareBusy: Boolean = false,
    val shareLoaded: Boolean = false, val shareLink: StudyShareLink? = null, val shareError: String? = null,
)

@HiltViewModel
class LearningViewModel @Inject constructor(
    private val repo: LearningRepository,
    private val flashcards: FlashcardRepository,
    private val student: StudentRepository,
    private val scores: ScoreRepository,
) : ViewModel() {
    private val _state = MutableStateFlow(LearningState())
    val state = _state.asStateFlow()
    private var mode = "exams"
    private var loadJob: Job? = null
    private var cardsJob: Job? = null
    private var shareJob: Job? = null

    fun load(mode: String, subjectId: Int? = _state.value.subjectId, refresh: Boolean = false) {
        this.mode = mode
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            if (refresh && mode == "flashcards") flashcards.refreshFlashcards()
            _state.update { it.copy(loading = true, error = null, weeks = emptyList(), team = null, published = emptyList()) }
            if (mode == "academic-calendar") {
                repo.academicCalendar().applyResult { copy(calendar = it) }
                _state.update { it.copy(loading = false) }
                return@launch
            }
            val subjectResult = student.enrolledSubjects()
            if (subjectResult is Outcome.Failure) {
                _state.update { it.copy(loading = false, error = subjectResult.message) }
                return@launch
            }
            val subjects = (subjectResult as Outcome.Success).data
            val selected = subjectId?.takeIf { id -> subjects.any { it.id == id } } ?: subjects.firstOrNull()?.id
            _state.update { it.copy(subjects = subjects, subjectId = selected) }
            when (mode) {
                "exams" -> repo.exams().applyResult { copy(exams = it) }
                "flashcards" -> {
                    val personal = async { flashcards.sets() }
                    val published = async { selected?.let { flashcards.publishedSets(it) } }
                    personal.await().applyResult { copy(personal = it) }
                    published.await()?.applyResult { copy(published = it) }
                }
                "syllabus" -> selected?.let { repo.syllabus(it).applyResult { copy(weeks = it) } }
                "team" -> selected?.let { repo.team(it).applyResult { copy(team = it) } }
                "transcript" -> {
                    val attendance = async { repo.attendanceSummary() }
                    val exams = async { repo.exams() }
                    val sheets = async { scores.subjects() }
                    attendance.await().applyResult { copy(attendance = it) }
                    exams.await().applyResult { copy(exams = it) }
                    sheets.await().applyResult { copy(sheetCounts = it.associate { row -> row.subject.id to row.sheets.size }) }
                }
            }
            _state.update { it.copy(loading = false) }
        }
    }
    private fun <T> Outcome<T>.applyResult(map: LearningState.(T) -> LearningState) {
        when (this) {
            is Outcome.Success -> _state.update { it.map(data) }
            is Outcome.Failure -> _state.update { it.copy(error = message) }
        }
    }
    fun exam(term: ExamTerm, confirm: Boolean = false) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null, conflict = null) }
            val result = if (term.isRegistered) repo.unregisterExam(term.id) else repo.registerExam(term.id, confirm)
            _state.update { it.copy(busy = false) }
            if (result is Outcome.Failure && result.errorCode == "EXAM_TIME_CONFLICT" && !term.isRegistered && !confirm)
                _state.update { it.copy(conflict = term) }
            else when (result) {
                is Outcome.Success -> load(mode)
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
        }
    }
    fun dismissConflict() = _state.update { it.copy(conflict = null) }
    fun open(set: StudySet, published: Boolean) {
        cardsJob?.cancel()
        shareJob?.cancel()
        _state.update { it.copy(sharing = false, shareLink = null, shareLoaded = false, shareError = null, shareBusy = false, shareLoading = false, openSet = set, openPublished = published, cards = emptyList(), cardsLoading = true, error = null) }
        cardsJob = viewModelScope.launch {
            flashcards.cards(set.id, published).applyResult { copy(cards = it) }
            _state.update { it.copy(cardsLoading = false) }
        }
    }
    fun closeSet() {
        cardsJob?.cancel(); shareJob?.cancel()
        _state.update { it.copy(openSet = null, cards = emptyList(), cardsLoading = false, sharing = false, shareLink = null, shareError = null, shareLoaded = false, shareBusy = false, shareLoading = false) }
    }
    fun showSharing() {
        val set = _state.value.openSet ?: return
        if (_state.value.openPublished || _state.value.shareBusy) return
        shareJob?.cancel()
        _state.update { it.copy(sharing = true, shareLoading = true, shareError = null, shareLoaded = false, shareLink = null) }
        shareJob = viewModelScope.launch {
            when (val result = flashcards.shareLink(set.id)) {
                is Outcome.Success -> _state.update { it.copy(shareLink = result.data, shareLoaded = true, shareLoading = false) }
                is Outcome.Failure -> _state.update { it.copy(shareError = result.message, shareLoading = false) }
            }
        }
    }
    fun closeSharing() {
        if (_state.value.shareBusy) return
        shareJob?.cancel()
        _state.update { it.copy(sharing = false, shareLink = null, shareLoaded = false, shareError = null, shareLoading = false) }
    }
    fun createShareLink() = changeSharing(revoke = false)
    fun revokeShareLink() = changeSharing(revoke = true)
    private fun changeSharing(revoke: Boolean) {
        val snapshot = _state.value
        val set = snapshot.openSet ?: return
        if (snapshot.openPublished || !snapshot.sharing || !snapshot.shareLoaded || snapshot.shareBusy || snapshot.shareLoading) return
        _state.update { it.copy(shareBusy = true, shareError = null) }
        shareJob = viewModelScope.launch {
            val result: Outcome<StudyShareLink?> = if (revoke) {
                when (val revoked = flashcards.revokeShareLink(set.id)) {
                    is Outcome.Success -> Outcome.Success(null)
                    is Outcome.Failure -> revoked
                }
            } else flashcards.createShareLink(set.id)
            when (result) {
                is Outcome.Success -> _state.update { it.copy(shareLink = result.data) }
                is Outcome.Failure -> _state.update { it.copy(shareError = result.message) }
            }
            _state.update { it.copy(shareBusy = false) }
        }
    }
    fun createSet(name: String) = mutate(refreshCards = false) {
        val subject = _state.value.subjectId ?: return@mutate Outcome.Success(Unit)
        when (val result = flashcards.createSet(subject, name)) {
            is Outcome.Success -> { open(result.data, false); Outcome.Success(Unit) }
            is Outcome.Failure -> result
        }
    }
    fun renameSet(name: String) = mutate(refreshCards = false) {
        flashcards.renameSet(requireNotNull(_state.value.openSet).id, name).also { result ->
            if (result is Outcome.Success) _state.update { it.copy(openSet = it.openSet?.copy(name = name.trim())) }
        }
    }
    fun deleteSet(set: StudySet) = mutate(refreshCards = false) { flashcards.deleteSet(set.id).also { if (it is Outcome.Success) closeSet() } }
    fun saveCard(id: Int?, question: String, answer: String) = mutate(refreshSets = id == null) {
        flashcards.saveCard(requireNotNull(_state.value.openSet).id, id, question, answer)
    }
    fun deleteCard(card: StudyCard) = mutate { flashcards.deleteCard(requireNotNull(_state.value.openSet).id, card.id) }
    private fun mutate(refreshCards: Boolean = true, refreshSets: Boolean = true, action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            when (val result = action()) {
                is Outcome.Success -> {
                    _state.update { it.copy(mutationDone = it.mutationDone + 1) }
                    val set = _state.value.openSet
                    if (refreshCards && set != null) open(set, _state.value.openPublished)
                    // Card edits only refresh that set. Published cards and subject lists are unchanged.
                    if (refreshSets) flashcards.sets().applyResult { copy(personal = it) }
                }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(busy = false) }
        }
    }
}
