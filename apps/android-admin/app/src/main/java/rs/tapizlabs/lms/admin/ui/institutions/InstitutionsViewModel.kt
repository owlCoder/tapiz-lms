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
    val refreshing: Boolean = false,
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
        viewModelScope.launch { fetchUniversities() }
    }

    fun openFaculties(university: InstitutionListUniversities200ResponseInner) {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Faculties(university)) }
        viewModelScope.launch { fetchFaculties(university) }
    }

    fun openDepartments(faculty: InstitutionListFacultiesByUniversity200ResponseInner) {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Departments(faculty)) }
        viewModelScope.launch { fetchDepartments(faculty) }
    }

    fun openChairs(department: AdminInstitutionListDepartmentsByFaculty200ResponseInner) {
        _uiState.update { it.copy(isLoading = true, error = null, level = InstitutionsLevel.Chairs(department)) }
        viewModelScope.launch { fetchChairs(department) }
    }

    /** Pull-to-refresh — re-fetches whichever level is currently visible, keeps existing content. */
    fun refresh() {
        _uiState.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch {
            when (val level = _uiState.value.level) {
                is InstitutionsLevel.Universities -> fetchUniversities()
                is InstitutionsLevel.Faculties -> fetchFaculties(level.university)
                is InstitutionsLevel.Departments -> fetchDepartments(level.faculty)
                is InstitutionsLevel.Chairs -> fetchChairs(level.department)
            }
        }
    }

    /** Re-fetches the current level after a mutation without re-showing the skeleton over already-populated content. */
    private fun reloadCurrentLevelQuietly() {
        val level = _uiState.value.level
        val isEmpty = when (level) {
            is InstitutionsLevel.Universities -> _uiState.value.universities.isEmpty()
            is InstitutionsLevel.Faculties -> _uiState.value.faculties.isEmpty()
            is InstitutionsLevel.Departments -> _uiState.value.departments.isEmpty()
            is InstitutionsLevel.Chairs -> _uiState.value.chairs.isEmpty()
        }
        if (isEmpty) {
            when (level) {
                is InstitutionsLevel.Universities -> loadUniversities()
                is InstitutionsLevel.Faculties -> openFaculties(level.university)
                is InstitutionsLevel.Departments -> openDepartments(level.faculty)
                is InstitutionsLevel.Chairs -> openChairs(level.department)
            }
        } else {
            refresh()
        }
    }

    private suspend fun fetchUniversities() {
        when (val result = repo.listUniversities()) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, universities = result.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }

    private suspend fun fetchFaculties(university: InstitutionListUniversities200ResponseInner) {
        when (val result = repo.listFaculties(university.id.toInt())) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, faculties = result.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }

    private suspend fun fetchDepartments(faculty: InstitutionListFacultiesByUniversity200ResponseInner) {
        when (val result = repo.listDepartments(faculty.id.toInt())) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, departments = result.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
        }
    }

    private suspend fun fetchChairs(department: AdminInstitutionListDepartmentsByFaculty200ResponseInner) {
        when (val result = repo.listChairs(department.id.toInt())) {
            is Outcome.Success -> _uiState.update { it.copy(isLoading = false, refreshing = false, chairs = result.data) }
            is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, refreshing = false, error = result.message) }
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
            finishForm(repo.createUniversity(name, shortName, city).toUnit()) { reloadCurrentLevelQuietly(); onDone(it) }
        }
    }

    fun updateUniversity(id: Int, name: String?, shortName: String?, city: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.updateUniversity(id, name, shortName, city, null).toUnit()) { reloadCurrentLevelQuietly(); onDone(it) }
        }
    }

    fun deleteUniversity(id: Int, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch { finishForm(repo.deleteUniversity(id)) { reloadCurrentLevelQuietly(); onDone(it) } }
    }

    // --- Faculty CRUD ---
    fun createFaculty(universityId: Int, name: String, shortName: String, city: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createFaculty(universityId, name, shortName, city).toUnit()) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    fun deleteFaculty(id: Int, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.deleteFaculty(id)) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    fun uploadFacultyLogo(id: Int, base64: String, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.uploadFacultyLogo(id, base64).toUnit()) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    fun deleteFacultyLogo(id: Int, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.deleteFacultyLogo(id).toUnit()) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    // --- Department CRUD ---
    fun createDepartment(facultyId: Int, name: String, shortName: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createDepartment(facultyId, name, shortName).toUnit()) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    fun toggleDepartmentActive(id: Int, isActive: Boolean, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.updateDepartment(id, null, null, isActive).toUnit()) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    // --- Chair CRUD ---
    fun createChair(departmentId: Int, name: String, shortName: String?, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.createChair(departmentId, name, shortName).toUnit()) {
                reloadCurrentLevelQuietly()
                onDone(it)
            }
        }
    }

    fun toggleChairActive(id: Int, isActive: Boolean, onDone: (Boolean) -> Unit) {
        setFormBusy()
        viewModelScope.launch {
            finishForm(repo.updateChair(id, null, null, isActive).toUnit()) {
                reloadCurrentLevelQuietly()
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
