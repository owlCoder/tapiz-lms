package site.tapiz.student.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import site.tapiz.student.core.Outcome
import site.tapiz.student.core.generateInstitutionalEmail
import site.tapiz.student.data.model.Faculty
import site.tapiz.student.data.model.RegisterRequest
import site.tapiz.student.data.model.StudyProgram
import site.tapiz.student.data.model.University
import site.tapiz.student.data.repository.AuthRepository
import site.tapiz.student.data.repository.InstitutionRepository
import java.util.Calendar
import javax.inject.Inject

data class RegisterUiState(
    // Institution cascade.
    val universities: List<University> = emptyList(),
    val faculties: List<Faculty> = emptyList(),
    val studyPrograms: List<StudyProgram> = emptyList(),
    val university: University? = null,
    val faculty: Faculty? = null,
    val studyProgram: StudyProgram? = null,
    val loadingFaculties: Boolean = false,
    val loadingPrograms: Boolean = false,
    // Personal / study fields.
    val firstName: String = "",
    val lastName: String = "",
    val indexNumber: String = "",
    val enrollmentYear: String = Calendar.getInstance().get(Calendar.YEAR).toString(),
    val grupa: String = "",
    val email: String = "",
    val emailEdited: Boolean = false,   // once the user types, stop auto-filling
    val password: String = "",
    // Submission.
    val loading: Boolean = false,
    val error: String? = null,
    val done: Boolean = false,
) {
    val enrollmentYears: List<String> =
        (Calendar.getInstance().get(Calendar.YEAR) downTo 2012).map { it.toString() }
}

/**
 * Registration orchestration: loads the university→faculty→study-program cascade,
 * auto-generates the institutional email, and submits. Kept separate from the
 * shared [AuthViewModel] (single responsibility).
 */
@HiltViewModel
class RegisterViewModel @Inject constructor(
    private val authRepo: AuthRepository,
    private val institutionRepo: InstitutionRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(RegisterUiState())
    val state: StateFlow<RegisterUiState> = _state.asStateFlow()

    init { loadUniversities() }

    fun clearError() = _state.update { it.copy(error = null) }

    private fun loadUniversities() {
        viewModelScope.launch {
            (institutionRepo.universities() as? Outcome.Success)?.let { r ->
                _state.update { it.copy(universities = r.data) }
            }
        }
    }

    fun selectUniversity(u: University) {
        _state.update {
            it.copy(
                university = u, faculty = null, studyProgram = null,
                faculties = emptyList(), studyPrograms = emptyList(), loadingFaculties = true,
            )
        }
        regenerateEmail()
        viewModelScope.launch {
            val faculties = (institutionRepo.faculties(u.id) as? Outcome.Success)?.data ?: emptyList()
            _state.update { it.copy(faculties = faculties, loadingFaculties = false) }
        }
    }

    fun selectFaculty(f: Faculty) {
        _state.update {
            it.copy(faculty = f, studyProgram = null, studyPrograms = emptyList(), loadingPrograms = true)
        }
        regenerateEmail()
        viewModelScope.launch {
            val programs = (institutionRepo.studyPrograms(f.id) as? Outcome.Success)?.data ?: emptyList()
            _state.update { it.copy(studyPrograms = programs, loadingPrograms = false) }
        }
    }

    fun selectStudyProgram(sp: StudyProgram) {
        _state.update { it.copy(studyProgram = sp) }
        regenerateEmail()
    }

    fun setFirstName(v: String) = _state.update { it.copy(firstName = v, error = null) }
    fun setLastName(v: String) { _state.update { it.copy(lastName = v, error = null) }; regenerateEmail() }
    fun setIndexNumber(v: String) { _state.update { it.copy(indexNumber = v.filter(Char::isDigit), error = null) }; regenerateEmail() }
    fun setEnrollmentYear(v: String) { _state.update { it.copy(enrollmentYear = v, error = null) }; regenerateEmail() }
    fun setGrupa(v: String) = _state.update { it.copy(grupa = v.filter(Char::isDigit), error = null) }
    fun setPassword(v: String) = _state.update { it.copy(password = v, error = null) }

    fun setEmail(v: String) = _state.update { it.copy(email = v, emailEdited = true, error = null) }

    /** Rebuilds the suggested email unless the user has manually edited it. */
    private fun regenerateEmail() {
        val s = _state.value
        if (s.emailEdited) return
        val generated = generateInstitutionalEmail(
            lastName = s.lastName,
            studyProgramShortName = s.studyProgram?.shortName.orEmpty(),
            indexNumber = s.indexNumber,
            enrollmentYear = s.enrollmentYear,
        )
        _state.update { it.copy(email = generated) }
    }

    fun submit() {
        val s = _state.value
        validate(s)?.let { msg -> _state.update { it.copy(error = msg) }; return }
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            val req = RegisterRequest(
                firstName = s.firstName.trim(),
                lastName = s.lastName.trim(),
                email = s.email.trim(),
                password = s.password,
                indexNumber = s.indexNumber.trim(),
                enrollmentYear = s.enrollmentYear.trim(),
                smer = s.studyProgram?.shortName.orEmpty(),
                studyProgramId = s.studyProgram?.id,
                grupa = s.grupa.trim().toIntOrNull(),
                universityId = s.university?.id,
                facultyId = s.faculty?.id,
            )
            when (val r = authRepo.register(req)) {
                is Outcome.Success -> _state.update { it.copy(loading = false, done = true) }
                is Outcome.Failure -> _state.update { it.copy(loading = false, error = r.message) }
            }
        }
    }

    private fun validate(s: RegisterUiState): String? = when {
        s.university == null -> "Izaberi univerzitet."
        s.faculty == null -> "Izaberi fakultet."
        s.studyProgram == null -> "Izaberi smer."
        s.firstName.isBlank() || s.lastName.isBlank() -> "Unesi ime i prezime."
        s.indexNumber.isBlank() -> "Unesi broj indeksa."
        s.email.isBlank() -> "Email nije generisan — proveri podatke."
        s.password.length < 8 -> "Lozinka mora imati najmanje 8 karaktera."
        else -> null
    }
}
