package rs.tapizlabs.lms.ui.search

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.data.repository.StudentRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

/** A material match, carrying the subject it belongs to so it can be opened. */
data class MaterialHit(
    val subject: Subject,
    val materialId: Int,
    val title: String,
    val subtitle: String?,
)

data class SearchUiState(
    val query: String = "",
    val loading: Boolean = false,
    val error: String? = null,
    val subjects: List<Subject> = emptyList(),
    val materials: List<MaterialHit> = emptyList(),
) {
    val hasQuery: Boolean get() = query.isNotBlank()
    val isEmpty: Boolean get() = subjects.isEmpty() && materials.isEmpty()
}

/**
 * Client-side search across the student's enrolled subjects and their materials.
 * There is no dedicated student search endpoint, so this filters cached data:
 * subjects match immediately; materials are fanned out per subject (cached, so
 * repeat queries don't re-hit the API). Input is debounced to avoid thrashing.
 */
@HiltViewModel
class SearchViewModel @Inject constructor(
    private val repo: StudentRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(SearchUiState())
    val state: StateFlow<SearchUiState> = _state.asStateFlow()

    private var searchJob: Job? = null

    fun onQueryChange(query: String) {
        _state.update { it.copy(query = query, error = null) }
        searchJob?.cancel()
        if (query.isBlank()) {
            _state.update { it.copy(loading = false, error = null, subjects = emptyList(), materials = emptyList()) }
            return
        }
        searchJob = viewModelScope.launch {
            delay(250) // debounce
            runSearch(query.trim())
        }
    }

    private suspend fun runSearch(query: String) {
        _state.update { it.copy(loading = true) }
        val q = query.lowercase()

        val enrolledResult = repo.enrolledSubjects()
        if (enrolledResult is Outcome.Failure) {
            if (_state.value.query.trim() == query) {
                _state.update { it.copy(loading = false, error = enrolledResult.message, subjects = emptyList(), materials = emptyList()) }
            }
            return
        }
        val enrolled = (enrolledResult as Outcome.Success).data
        val matchedSubjects = enrolled.filter { s ->
            s.name.lowercase().contains(q) ||
                s.code.lowercase().contains(q) ||
                s.academicYear.lowercase().contains(q)
        }

        // Search materials only within enrolled subjects (the only ones the
        // student can open), in parallel and from cache.
        val semaphore = Semaphore(4)
        val materialResults = coroutineScope {
            enrolled.map { subject ->
                async {
                    val result = semaphore.withPermit { repo.materials(subject.id) }
                    val materials = (result as? Outcome.Success)?.data ?: emptyList()
                    val failed = result is Outcome.Failure
                    materials.filter { m ->
                        m.title.lowercase().contains(q) ||
                            (m.description?.lowercase()?.contains(q) == true) ||
                            m.attachments.any { it.fileName.lowercase().contains(q) }
                    }.map { m ->
                        MaterialHit(
                            subject = subject,
                            materialId = m.id,
                            title = m.title.ifBlank { CurrentStrings.value.materialDefaultTitle },
                            subtitle = listOfNotNull(subject.name, m.category?.takeIf { it.isNotBlank() })
                                .joinToString(" · "),
                        )
                    } to failed
                }
            }.awaitAll()
        }
        val materialHits = materialResults.flatMap { it.first }
        val hasPartialFailure = materialResults.any { it.second }

        // Ignore stale results if the query changed while we were searching.
        if (_state.value.query.trim() != query) return
        _state.update {
            it.copy(
                loading = false,
                error = if (hasPartialFailure) CurrentStrings.value.materialsPartiallyUnavailableError else null,
                subjects = matchedSubjects,
                materials = materialHits,
            )
        }
    }
}
