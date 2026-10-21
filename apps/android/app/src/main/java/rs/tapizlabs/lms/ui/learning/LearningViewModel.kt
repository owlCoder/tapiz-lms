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
)

@HiltViewModel
class LearningViewModel @Inject constructor(
    private val repo: LearningRepository,
    private val student: StudentRepository,
    private val scores: ScoreRepository,
) : ViewModel() {
    private val _state = MutableStateFlow(LearningState())
    val state = _state.asStateFlow()
    private var mode = "exams"
    private var loadJob: Job? = null
    private var cardsJob: Job? = null

    fun load(mode: String, subjectId: Int? = _state.value.subjectId) {
        this.mode = mode
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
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
                    val personal = async { repo.sets() }
                    val published = async { selected?.let { repo.publishedSets(it) } }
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
        _state.update { it.copy(openSet = set, openPublished = published, cards = emptyList(), cardsLoading = true, error = null) }
        cardsJob = viewModelScope.launch {
            repo.cards(set.id, published).applyResult { copy(cards = it) }
            _state.update { it.copy(cardsLoading = false) }
        }
    }
    fun closeSet() { cardsJob?.cancel(); _state.update { it.copy(openSet = null, cards = emptyList()) } }
    fun createSet(name: String) = mutate {
        val subject = _state.value.subjectId ?: return@mutate Outcome.Success(Unit)
        when (val result = repo.createSet(subject, name)) {
            is Outcome.Success -> { open(result.data, false); Outcome.Success(Unit) }
            is Outcome.Failure -> result
        }
    }
    fun renameSet(name: String) = mutate {
        repo.renameSet(requireNotNull(_state.value.openSet).id, name).also { result ->
            if (result is Outcome.Success) _state.update { it.copy(openSet = it.openSet?.copy(name = name.trim())) }
        }
    }
    fun deleteSet(set: StudySet) = mutate { repo.deleteSet(set.id).also { if (it is Outcome.Success) closeSet() } }
    fun saveCard(id: Int?, question: String, answer: String) = mutate {
        repo.saveCard(requireNotNull(_state.value.openSet).id, id, question, answer)
    }
    fun deleteCard(card: StudyCard) = mutate { repo.deleteCard(requireNotNull(_state.value.openSet).id, card.id) }
    private fun mutate(action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            when (val result = action()) {
                is Outcome.Success -> {
                    _state.update { it.copy(mutationDone = it.mutationDone + 1) }
                    val set = _state.value.openSet
                    if (set != null) open(set, _state.value.openPublished)
                    load(mode)
                }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(busy = false) }
        }
    }
}
