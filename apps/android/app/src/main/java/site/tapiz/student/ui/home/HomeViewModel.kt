package site.tapiz.student.ui.home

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
import site.tapiz.student.core.Outcome
import site.tapiz.student.data.model.Session
import site.tapiz.student.data.model.Subject
import site.tapiz.student.data.repository.StudentRepository
import javax.inject.Inject

/**
 * A session paired with its subject, plus whether the student attended it — the
 * dashboard agenda doubles as an attendance log when looking at past days.
 */
data class AgendaItem(
    val subject: Subject,
    val session: Session,
    val attended: Boolean,
)

data class HomeUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val subjects: List<Subject> = emptyList(),
    val agenda: List<AgendaItem> = emptyList(),
    val error: String? = null,
)

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init { load() }

    /** Re-pull dashboard data (used on resume so a fresh check-in shows up). */
    fun refresh() = load()

    /** Pull-to-refresh: bypass caches, no skeleton flicker. */
    fun pullRefresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            repo.invalidateAttendance()
            fetch()
        }
    }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        when (val subjectsResult = repo.enrolledSubjects()) {
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = subjectsResult.message) }
            is Outcome.Success -> {
                val subjects = subjectsResult.data
                _state.update { it.copy(subjects = subjects) }

                // Fan out per subject in parallel: pull its sessions AND the
                // student's attendance, then mark each session attended/not.
                // (There's no global "all my sessions" endpoint.)
                val agenda = coroutineScope {
                    subjects.map { subject ->
                        async {
                            val sessions = (repo.sessions(subject.id) as? Outcome.Success)?.data ?: emptyList()
                            val attendedIds = (repo.attendance(subject.id) as? Outcome.Success)
                                ?.data?.attendances?.mapNotNull { it.session?.id }?.toSet() ?: emptySet()
                            sessions.map { AgendaItem(subject, it, attended = it.id in attendedIds) }
                        }
                    }.awaitAll().flatten()
                }

                _state.update { it.copy(loading = false, refreshing = false, agenda = agenda) }
            }
        }
    }
}
