package rs.tapizlabs.lms.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.generateInstitutionalEmail
import rs.tapizlabs.lms.data.model.Faculty
import rs.tapizlabs.lms.data.model.RegisterRequest
import rs.tapizlabs.lms.data.model.StudyProgram
import rs.tapizlabs.lms.data.model.University
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.data.repository.InstitutionRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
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
    val confirmPassword: String = "",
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
    private var facultiesJob: Job? = null
    private var programsJob: Job? = null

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
        facultiesJob?.cancel()
        programsJob?.cancel()
        _state.update {
            it.copy(
                university = u, faculty = null, studyProgram = null,
                faculties = emptyList(), studyPrograms = emptyList(), loadingFaculties = true,
                error = null,
            )
        }
        regenerateEmail()
        facultiesJob = viewModelScope.launch {
            val faculties = (institutionRepo.faculties(u.id) as? Outcome.Success)?.data ?: emptyList()
            _state.update {
                if (it.university?.id == u.id) it.copy(faculties = faculties, loadingFaculties = false) else it
            }
        }
    }

    fun selectFaculty(f: Faculty) {
        programsJob?.cancel()
        _state.update {
            it.copy(faculty = f, studyProgram = null, studyPrograms = emptyList(), loadingPrograms = true, error = null)
        }
        regenerateEmail()
        programsJob = viewModelScope.launch {
            val programs = (institutionRepo.studyPrograms(f.id) as? Outcome.Success)?.data ?: emptyList()
            _state.update {
                if (it.faculty?.id == f.id) it.copy(studyPrograms = programs, loadingPrograms = false) else it
            }
        }
    }

    fun selectStudyProgram(sp: StudyProgram) {
        _state.update { it.copy(studyProgram = sp, error = null) }
        regenerateEmail()
    }

    fun setFirstName(v: String) = _state.update { it.copy(firstName = v, error = null) }
    fun setLastName(v: String) { _state.update { it.copy(lastName = v, error = null) }; regenerateEmail() }
    fun setIndexNumber(v: String) { _state.update { it.copy(indexNumber = v.filter(Char::isDigit), error = null) }; regenerateEmail() }
    fun setEnrollmentYear(v: String) { _state.update { it.copy(enrollmentYear = v, error = null) }; regenerateEmail() }
    fun setGrupa(v: String) = _state.update { it.copy(grupa = v.filter(Char::isDigit), error = null) }
    fun setPassword(v: String) = _state.update { it.copy(password = v, error = null) }
    fun setConfirmPassword(v: String) = _state.update { it.copy(confirmPassword = v, error = null) }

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

    /**
     * Validates only the fields belonging to [step] (0-based, matching the web
     * STEPS order: Institucija / Studije / Lični podaci / Lozinka). Returns an
     * error string to block advancing, or `null` if the step is complete.
     * Surfaces the error into state as a side effect so the UI just calls this.
     */
    fun validateStep(step: Int): String? {
        val s = _state.value
        val strings = CurrentStrings.value
        val msg = when (step) {
            0 -> when {
                s.university == null -> strings.registerChooseUniversityError
                s.faculty == null -> strings.registerChooseFacultyError
                s.studyProgram == null -> strings.registerChooseProgramError
                else -> null
            }
            1 -> when {
                s.indexNumber.isBlank() -> strings.registerEnterIndexError
                s.enrollmentYear.isBlank() -> strings.registerChooseEnrollmentYearError
                else -> null
            }
            2 -> when {
                s.firstName.isBlank() || s.lastName.isBlank() -> strings.registerEnterNameError
                s.email.isBlank() -> strings.registerEmailNotGeneratedStepError
                else -> null
            }
            else -> null
        }
        if (msg != null) _state.update { it.copy(error = msg) } else clearError()
        return msg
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

    private fun validate(s: RegisterUiState): String? {
        val strings = CurrentStrings.value
        return when {
            s.university == null -> strings.registerChooseUniversityError
            s.faculty == null -> strings.registerChooseFacultyError
            s.studyProgram == null -> strings.registerChooseProgramError
            s.firstName.isBlank() || s.lastName.isBlank() -> strings.registerEnterNameError
            s.indexNumber.isBlank() -> strings.registerEnterIndexError
            s.email.isBlank() -> strings.registerEmailNotGeneratedError
            s.password.length < 8 -> strings.registerPasswordLengthErrorMessage
            s.password != s.confirmPassword -> strings.registerPasswordMismatchError
            else -> null
        }
    }
}

/** 0–3 strength score for a password, used by the registration strength meter. */
fun passwordStrength(pw: String): Int {
    if (pw.isEmpty()) return 0
    var score = 0
    if (pw.length >= 8) score++
    if (pw.length >= 12) score++
    if (pw.any(Char::isDigit) && pw.any(Char::isLetter)) score++
    if (pw.any { !it.isLetterOrDigit() }) score++
    return score.coerceIn(0, 3)
}
