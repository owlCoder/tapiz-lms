package rs.tapizlabs.lms.ui.assistant.teams

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.AssistantSubjectsRepository
import rs.tapizlabs.lms.data.repository.TeamsRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AssistantTeamsState(
    val subjects: List<Subject> = emptyList(), val subjectId: Int = 0,
    val loading: Boolean = true, val busy: Boolean = false, val error: String? = null,
    val teams: List<AssistantTeam> = emptyList(), val roster: List<StudentRef> = emptyList(),
    val rosterLoading: Boolean = false, val rosterError: String? = null,
    val panel: String = "", val teamId: Int = 0, val name: String = "", val query: String = "",
    val selected: List<Int> = emptyList(), val removeId: Int = 0, val message: String? = null,
) {
    val team get() = teams.firstOrNull { it.id == teamId }
    val available: List<StudentRef> get() {
        val assigned = teams.flatMap { it.members }.map { it.studentId }.toHashSet()
        return roster.filterNot { it.id in assigned }
    }
}

@HiltViewModel
class AssistantTeamsViewModel @Inject constructor(
    private val repo: TeamsRepository, private val subjectsRepo: AssistantSubjectsRepository,
    private val saved: SavedStateHandle,
) : ViewModel() {
    private val _state = MutableStateFlow(AssistantTeamsState(
        subjectId = saved["selectedSubject"] ?: 0, panel = saved["panel"] ?: "",
        teamId = saved["team"] ?: 0, name = saved["name"] ?: "", query = saved["query"] ?: "",
        selected = saved.get<IntArray>("selected")?.toList().orEmpty(), removeId = saved["remove"] ?: 0,
    ))
    val state = _state.asStateFlow()
    private var loadJob: Job? = null
    private var rosterJob: Job? = null
    private var bound = false
    private var initialId = 0

    fun bind(initialSubjectId: Int) {
        if (bound) return
        bound = true
        initialId = initialSubjectId
        _state.update { it.copy(loading = true, error = null) }
        loadJob = viewModelScope.launch {
            when (val r = subjectsRepo.subjects(archived = false)) {
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
                is Outcome.Success -> {
                    val requested = _state.value.subjectId.takeIf { it > 0 } ?: initialSubjectId
                    // An archived subject opened from its detail page must not silently select another subject.
                    val subjects = if (requested > 0 && r.data.none { it.id == requested }) {
                        when (val archived = subjectsRepo.subjects(archived = true)) {
                            is Outcome.Success -> (r.data + archived.data).distinctBy { it.id }
                            is Outcome.Failure -> { _state.update { it.copy(loading = false, error = archived.message) }; return@launch }
                        }
                    } else r.data
                    _state.update { it.copy(subjects = subjects) }
                    if (requested > 0 && subjects.none { it.id == requested }) {
                        _state.update { it.copy(subjectId = 0, loading = false, error = CurrentStrings.value.teams.unavailable) }
                        return@launch
                    }
                    val id = requested.takeIf { candidate -> subjects.any { it.id == candidate } }
                        ?: subjects.firstOrNull()?.id ?: 0
                    if (id == 0) _state.update { it.copy(loading = false) }
                    else {
                        _state.update { it.copy(subjectId = id) }; saved["selectedSubject"] = id
                        fetch(id)
                        if (_state.value.panel == "add") loadRoster()
                    }
                }
            }
        }
    }
    fun selectSubject(id: Int) {
        if (id == _state.value.subjectId || _state.value.busy) return
        loadJob?.cancel(); rosterJob?.cancel(); close()
        saved["selectedSubject"] = id
        _state.update { it.copy(subjectId = id, teams = emptyList(), roster = emptyList(), loading = true, error = null) }
        loadJob = viewModelScope.launch { fetch(id) }
    }
    private suspend fun fetch(id: Int) {
        when (val r = repo.teams(id)) {
            is Outcome.Success -> _state.update { it.copy(teams = r.data, loading = false, error = null) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
        }
    }
    fun refresh() {
        if (_state.value.busy || _state.value.loading) return
        val id = _state.value.subjectId
        if (id == 0) { bound = false; bind(initialId); return }
        loadJob?.cancel()
        _state.update { it.copy(loading = true, error = null) }
        loadJob = viewModelScope.launch { repo.refresh(id); fetch(id) }
    }
    private fun panel(value: String) { saved["panel"] = value; _state.update { it.copy(panel = value, error = null) } }
    fun close() {
        if (_state.value.busy) return
        rosterJob?.cancel(); saved["selected"] = intArrayOf(); saved["query"] = ""; saved["name"] = ""
        _state.update { it.copy(selected = emptyList(), query = "", name = "", rosterError = null) }
        panel("")
    }
    fun openName(team: AssistantTeam? = null) {
        saved["team"] = team?.id ?: 0; saved["name"] = team?.name.orEmpty()
        _state.update { it.copy(teamId = team?.id ?: 0, name = team?.name.orEmpty()) }; panel("name")
    }
    fun name(value: String) { saved["name"] = value.take(100); _state.update { it.copy(name = value.take(100)) } }
    fun openMembers(team: AssistantTeam) { saved["team"] = team.id; _state.update { it.copy(teamId = team.id) }; panel("members") }
    fun openAdd() { panel("add"); loadRoster() }
    fun backToMembers() {
        if (_state.value.busy) return
        rosterJob?.cancel(); saved["selected"] = intArrayOf(); saved["query"] = ""
        _state.update { it.copy(selected = emptyList(), query = "", rosterError = null) }; panel("members")
    }
    fun loadRoster(refresh: Boolean = false) {
        rosterJob?.cancel(); val id = _state.value.subjectId
        _state.update { it.copy(rosterLoading = true, rosterError = null) }
        rosterJob = viewModelScope.launch {
            if (refresh) subjectsRepo.refreshEnrolledStudents(id)
            when (val r = subjectsRepo.enrolledStudents(id)) {
                is Outcome.Success -> {
                    val roster = r.data.map { row -> row.student }
                    val ids = roster.map { it.id }.toHashSet()
                    val selected = _state.value.selected.filter { it in ids }
                    saved["selected"] = selected.toIntArray()
                    _state.update { it.copy(roster = roster, rosterLoading = false, selected = selected) }
                }
                is Outcome.Failure -> _state.update { it.copy(rosterLoading = false, rosterError = r.message) }
            }
        }
    }
    fun query(value: String) { saved["query"] = value; _state.update { it.copy(query = value) } }
    fun toggle(id: Int) {
        if (_state.value.busy || _state.value.available.none { it.id == id }) return
        val current = _state.value.selected
        val next = if (id in current) current - id else if (current.size < 200) current + id else current
        saved["selected"] = next.toIntArray(); _state.update { it.copy(selected = next) }
    }
    fun askDelete(team: AssistantTeam) { saved["team"] = team.id; _state.update { it.copy(teamId = team.id) }; panel("delete") }
    fun askRemove(id: Int) { saved["remove"] = id; _state.update { it.copy(removeId = id) }; panel("remove") }
    fun consumeMessage() { _state.update { it.copy(message = null) } }
    private fun patch(team: AssistantTeam) = _state.update { s ->
        s.copy(teams = if (s.teams.any { it.id == team.id }) s.teams.map { if (it.id == team.id) team else it } else s.teams + team)
    }
    private fun mutate(action: suspend (Int, Int) -> Outcome<Unit>) {
        if (_state.value.busy) return
        val s = _state.value
        _state.update { it.copy(busy = true, error = null) }
        viewModelScope.launch {
            when (val r = action(s.subjectId, s.teamId)) {
                is Outcome.Failure -> _state.update { it.copy(error = r.message) }
                is Outcome.Success -> Unit
            }
            _state.update { it.copy(busy = false) }
        }
    }
    fun saveName() {
        val s = _state.value; val name = s.name.trim()
        if (name.isEmpty() || s.subjectId <= 0 || s.loading) return
        mutate { subject, team ->
            val r = if (team == 0) repo.create(subject, name) else repo.rename(subject, team, name)
            if (r is Outcome.Success) { patch(r.data); panel(""); _state.update { it.copy(message = CurrentStrings.value.teams.saved) } }
            r.toUnit()
        }
    }
    fun addMembers() {
        val availableIds = _state.value.available.map { it.id }.toHashSet()
        val ids = _state.value.selected.filter { it in availableIds }
        if (ids.isEmpty()) return
        mutate { subject, team ->
            val r = repo.addMembers(subject, team, ids)
            if (r is Outcome.Success) {
                patch(r.data.team); saved["selected"] = intArrayOf(); saved["query"] = ""
                _state.update { it.copy(selected = emptyList(), query = "", message = CurrentStrings.value.teams.added(r.data.added.size, r.data.duplicates.size)) }
                panel("members")
            }
            r.toUnit()
        }
    }
    fun delete() = mutate { subject, team ->
        repo.delete(subject, team).also { r -> if (r is Outcome.Success) {
            _state.update { it.copy(teams = it.teams.filterNot { row -> row.id == team }, message = CurrentStrings.value.teams.deleted) }; panel("")
        } }
    }
    fun remove() {
        val id = _state.value.removeId
        mutate { subject, team ->
            val r = repo.removeMember(subject, team, id)
            if (r is Outcome.Success) { patch(r.data); panel("members"); _state.update { it.copy(message = CurrentStrings.value.teams.removed) } }
            r.toUnit()
        }
    }
    private fun <T> Outcome<T>.toUnit(): Outcome<Unit> = when (this) {
        is Outcome.Success -> Outcome.Success(Unit)
        is Outcome.Failure -> this
    }
}
