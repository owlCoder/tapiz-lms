package rs.tapizlabs.lms.admin.ui.institutions

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.InstitutionRepository
import rs.tapizlabs.lms.admin.data.repository.toUnit
import rs.tapizlms.sdk.generated.models.AdminInstitutionListChairsByDepartment200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminInstitutionListDepartmentsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import javax.inject.Inject

/** Which drill-down level is showing. */
sealed interface InstitutionsLevel {
    data object Universities : InstitutionsLevel
    data class Faculties(val university: InstitutionListUniversities200ResponseInner) : InstitutionsLevel
    data class Departments(val faculty: InstitutionListFacultiesByUniversity200ResponseInner) : InstitutionsLevel
    data class Chairs(val department: AdminInstitutionListDepartmentsByFaculty200ResponseInner) : InstitutionsLevel
}

data class InstitutionsUiState(
    val level: InstitutionsLevel = InstitutionsLevel.Universities,
    val isLoading: Boolean = false,
    val error: String? = null,
    val universities: List<InstitutionListUniversities200ResponseInner> = emptyList(),
    val faculties: List<InstitutionListFacultiesByUniversity200ResponseInner> = emptyList(),
    val departments: List<AdminInstitutionListDepartmentsByFaculty200ResponseInner> = emptyList(),
    val chairs: List<AdminInstitutionListChairsByDepartment200ResponseInner> = emptyList(),
    val formError: String? = null,
    val formInProgress: Boolean = false,
)

@HiltViewModel
class InstitutionsViewModel @Inject constructor(
    private val repo: InstitutionRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(InstitutionsUiState())
    val uiState: StateFlow<InstitutionsUiState> = _uiState.asStateFlow()

    init {
        loadUniversities()
    }

    fun loadUniversities() {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Universities) }
        viewModelScope.launch {
            when (val result = repo.listUniversities()) {
                is Outcome.Success -> _uiState.update { it.copy(isLoading = false, universities = result.data) }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun openFaculties(university: InstitutionListUniversities200ResponseInner) {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Faculties(university)) }
        viewModelScope.launch {
            when (val result = repo.listFaculties(university.id.toInt())) {
                is Outcome.Success -> _uiState.update { it.copy(isLoading = false, faculties = result.data) }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun openDepartments(faculty: InstitutionListFacultiesByUniversity200ResponseInner) {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Departments(faculty)) }
        viewModelScope.launch {
            when (val result = repo.listDepartments(faculty.id.toInt())) {
                is Outcome.Success -> _uiState.update { it.copy(isLoading = false, departments = result.data) }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    fun openChairs(department: AdminInstitutionListDepartmentsByFaculty200ResponseInner) {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Chairs(department)) }
        viewModelScope.launch {
            when (val result = repo.listChairs(department.id.toInt())) {
                is Outcome.Success -> _uiState.update { it.copy(isLoading = false, chairs = result.data) }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = result.message) }
            }
        }
    }

    /** Back navigation across the drill-down levels. Returns true if it navigated (vs. should exit the screen). */
    fun back(): Boolean {
        when (val level = _uiState.value.level) {
            is InstitutionsLevel.Universities -> return false
            is InstitutionsLevel.Faculties -> loadUniversities()
            is InstitutionsLevel.Departments -> openFaculties(universityOf(level))
            is InstitutionsLevel.Chairs -> {
                // We don't retain the parent faculty reference for chairs level directly;
                // re-derive from the department's facultyId by returning to Departments
                // requires the faculty object, which we keep in state via `pendingFaculty`.
                val faculty = pendingFacultyForChairs ?: return false
                openDepartments(faculty)
            }
        }
        return true
    }

    // Kept alongside Chairs level so `back()` can return to the right Departments list
    // without re-fetching the faculty (list drill-down doesn't otherwise track parents).
    private var pendingFacultyForChairs: InstitutionListFacultiesByUniversity200ResponseInner? = null

    fun openChairsFrom(faculty: InstitutionListFacultiesByUniversity200ResponseInner, department: AdminInstitutionListDepartmentsByFaculty200ResponseInner) {
        pendingFacultyForChairs = faculty
        openChairs(department)
    }

    private fun universityOf(level: InstitutionsLevel.Departments): InstitutionListUniversities200ResponseInner {
        // Departments level only stores the faculty; university is looked up from the last loaded list.
        return _uiState.value.universities.firstOrNull { it.id.toInt() == level.faculty.universityId.toInt() }
            ?: InstitutionListUniversities200ResponseInner(
                id = level.faculty.universityId,
                name = "",
                shortName = "",
                city = null,
                country = null,
                contactEmail = null,
                website = null,
                plan = InstitutionListUniversities200ResponseInner.Plan.starter,
                licenseActive = null,
                licenseExpiresAt = null,
                licenseUpdatedAt = null,
                isActive = null,
                createdAt = null,
            )
    }

    // --- University CRUD ---
    fun createUniversity(name: String, shortName: String, city: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createUniversity(name, shortName, city).toUnit()) { loadUniversities(); onDone(it) }
        }
    }

    fun updateUniversity(id: Int, name: String?, shortName: String?, city: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.updateUniversity(id, name, shortName, city, null).toUnit()) { loadUniversities(); onDone(it) }
        }
    }

    fun deleteUniversity(id: Int, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch { finishForm(repo.deleteUniversity(id)) { loadUniversities(); onDone(it) } }
    }

    // --- Faculty CRUD ---
    fun createFaculty(universityId: Int, name: String, shortName: String, city: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createFaculty(universityId, name, shortName, city).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Faculties)?.university?.let(::openFaculties)
                onDone(it)
            }
        }
    }

    fun deleteFaculty(id: Int, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.deleteFaculty(id)) {
                (_uiState.value.level as? InstitutionsLevel.Faculties)?.university?.let(::openFaculties)
                onDone(it)
            }
        }
    }

    fun uploadFacultyLogo(id: Int, base64: String, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.uploadFacultyLogo(id, base64).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Faculties)?.university?.let(::openFaculties)
                onDone(it)
            }
        }
    }

    fun deleteFacultyLogo(id: Int, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.deleteFacultyLogo(id).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Faculties)?.university?.let(::openFaculties)
                onDone(it)
            }
        }
    }

    // --- Department CRUD ---
    fun createDepartment(facultyId: Int, name: String, shortName: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createDepartment(facultyId, name, shortName).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Departments)?.faculty?.let(::openDepartments)
                onDone(it)
            }
        }
    }

    fun toggleDepartmentActive(id: Int, isActive: Boolean, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.updateDepartment(id, null, null, isActive).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Departments)?.faculty?.let(::openDepartments)
                onDone(it)
            }
        }
    }

    // --- Chair CRUD ---
    fun createChair(departmentId: Int, name: String, shortName: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createChair(departmentId, name, shortName).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Chairs)?.department?.let(::openChairs)
                onDone(it)
            }
        }
    }

    fun toggleChairActive(id: Int, isActive: Boolean, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.updateChair(id, null, null, isActive).toUnit()) {
                (_uiState.value.level as? InstitutionsLevel.Chairs)?.department?.let(::openChairs)
                onDone(it)
            }
        }
    }

    private fun setFormBusy() = _uiState.update { it.copy(formInProgress = true, formError = null) }

    private fun finishForm(outcome: Outcome<Unit>, onSuccess: (Boolean) -> Unit) {
        when (outcome) {
            is Outcome.Success -> {
                _uiState.update { it.copy(formInProgress = false) }
                onSuccess(true)
            }
            is Outcome.Failure -> {
                _uiState.update { it.copy(formInProgress = false, formError = outcome.message) }
                onSuccess(false)
            }
        }
    }
}
