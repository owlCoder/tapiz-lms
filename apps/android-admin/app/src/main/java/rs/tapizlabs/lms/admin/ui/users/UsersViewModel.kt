package rs.tapizlabs.lms.admin.ui.users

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
import rs.tapizlabs.lms.admin.data.repository.UserAdminRepository
import rs.tapizlms.sdk.generated.models.AdminUserListAssistants200ResponseDataInner
import rs.tapizlms.sdk.generated.models.AdminUserListManagers200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminUserListStudents200ResponseDataInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import javax.inject.Inject

data class UsersUiState(
    val tab: Int = 0,
    // Assistants
    val assistants: List<AdminUserListAssistants200ResponseDataInner> = emptyList(),
    val assistantsTotalPages: Int = 1,
    val assistantsPage: Int = 1,
    val assistantsSearch: String = "",
    val assistantsLoading: Boolean = false,
    val assistantsRefreshing: Boolean = false,
    val assistantsError: String? = null,
    // Students
    val students: List<AdminUserListStudents200ResponseDataInner> = emptyList(),
    val studentsTotalPages: Int = 1,
    val studentsPage: Int = 1,
    val studentsSearch: String = "",
    val studentsLoading: Boolean = false,
    val studentsRefreshing: Boolean = false,
    val studentsError: String? = null,
    // Managers
    val managers: List<AdminUserListManagers200ResponseInner> = emptyList(),
    val managersLoading: Boolean = false,
    val managersRefreshing: Boolean = false,
    val managersError: String? = null,
    // Shared
    val universities: List<InstitutionListUniversities200ResponseInner> = emptyList(),
    val actionInProgress: Boolean = false,
    val actionError: String? = null,
    val resetPasswordResult: String? = null,
)

@HiltViewModel
class UsersViewModel @Inject constructor(
    private val userRepo: UserAdminRepository,
    private val institutionRepo: InstitutionRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(UsersUiState())
    val uiState: StateFlow<UsersUiState> = _uiState.asStateFlow()

    init {
        loadAssistants()
        loadUniversitiesForFilters()
    }

    fun selectTab(index: Int) {
        _uiState.update { it.copy(tab = index) }
        when (index) {
            0 -> if (_uiState.value.assistants.isEmpty()) loadAssistants()
            1 -> if (_uiState.value.students.isEmpty()) loadStudents()
            2 -> if (_uiState.value.managers.isEmpty()) loadManagers()
        }
    }

    private fun loadUniversitiesForFilters() {
        viewModelScope.launch {
            val result = institutionRepo.listUniversities()
            if (result is Outcome.Success) _uiState.update { it.copy(universities = result.data) }
        }
    }

    // --- Assistants ---
    fun onAssistantsSearchChange(value: String) = _uiState.update { it.copy(assistantsSearch = value) }

    fun loadAssistants(page: Int = 1, universityId: Int? = null, facultyId: Int? = null) {
        _uiState.update { it.copy(assistantsLoading = true, assistantsError = null) }
        viewModelScope.launch { fetchAssistants(page, universityId, facultyId) }
    }

    /** Pull-to-refresh — keeps the existing list visible, shows only the spinner. */
    fun refreshAssistants() {
        _uiState.update { it.copy(assistantsRefreshing = true, assistantsError = null) }
        viewModelScope.launch { fetchAssistants(page = _uiState.value.assistantsPage) }
    }

    private suspend fun fetchAssistants(page: Int, universityId: Int? = null, facultyId: Int? = null) {
        val state = _uiState.value
        when (val result = userRepo.listAssistants(page = page, search = state.assistantsSearch.ifBlank { null }, universityId = universityId, facultyId = facultyId)) {
            is Outcome.Success -> _uiState.update {
                it.copy(assistantsLoading = false, assistantsRefreshing = false, assistants = result.data.data, assistantsPage = result.data.page, assistantsTotalPages = result.data.totalPages)
            }
            is Outcome.Failure -> _uiState.update { it.copy(assistantsLoading = false, assistantsRefreshing = false, assistantsError = result.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-populated list. */
    private fun reloadAssistantsQuietly() {
        val page = _uiState.value.assistantsPage
        if (_uiState.value.assistants.isEmpty()) loadAssistants(page = page) else refreshAssistants()
    }

    fun toggleAssistantActive(id: Int, isActive: Boolean) {
        viewModelScope.launch {
            when (val result = userRepo.activateAssistant(id, isActive)) {
                is Outcome.Success -> reloadAssistantsQuietly()
                is Outcome.Failure -> _uiState.update { it.copy(actionError = result.message) }
            }
        }
    }

    fun updateAssistantInstitution(id: Int, universityId: Int?, facultyId: Int?, departmentId: Int?, chairId: Int?, onDone: (Boolean) -> Unit) {
        _uiState.update { it.copy(actionInProgress = true, actionError = null) }
        viewModelScope.launch {
            when (val result = userRepo.updateAssistantInstitution(id, universityId, facultyId, departmentId, chairId)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(actionInProgress = false) }
                    reloadAssistantsQuietly()
                    onDone(true)
                }
                is Outcome.Failure -> {
                    _uiState.update { it.copy(actionInProgress = false, actionError = result.message) }
                    onDone(false)
                }
            }
        }
    }

    // --- Students ---
    fun onStudentsSearchChange(value: String) = _uiState.update { it.copy(studentsSearch = value) }

    fun loadStudents(page: Int = 1, universityId: Int? = null, facultyId: Int? = null) {
        _uiState.update { it.copy(studentsLoading = true, studentsError = null) }
        viewModelScope.launch { fetchStudents(page, universityId, facultyId) }
    }

    /** Pull-to-refresh — keeps the existing list visible, shows only the spinner. */
    fun refreshStudents() {
        _uiState.update { it.copy(studentsRefreshing = true, studentsError = null) }
        viewModelScope.launch { fetchStudents(page = _uiState.value.studentsPage) }
    }

    private suspend fun fetchStudents(page: Int, universityId: Int? = null, facultyId: Int? = null) {
        val state = _uiState.value
        when (val result = userRepo.listStudents(page = page, search = state.studentsSearch.ifBlank { null }, universityId = universityId, facultyId = facultyId)) {
            is Outcome.Success -> _uiState.update {
                it.copy(studentsLoading = false, studentsRefreshing = false, students = result.data.data, studentsPage = result.data.page, studentsTotalPages = result.data.totalPages)
            }
            is Outcome.Failure -> _uiState.update { it.copy(studentsLoading = false, studentsRefreshing = false, studentsError = result.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-populated list. */
    private fun reloadStudentsQuietly() {
        val page = _uiState.value.studentsPage
        if (_uiState.value.students.isEmpty()) loadStudents(page = page) else refreshStudents()
    }

    fun toggleStudentActive(id: Int, isActive: Boolean) {
        viewModelScope.launch {
            when (val result = userRepo.activateStudent(id, isActive)) {
                is Outcome.Success -> reloadStudentsQuietly()
                is Outcome.Failure -> _uiState.update { it.copy(actionError = result.message) }
            }
        }
    }

    fun updateStudentFaculty(id: Int, universityId: Int?, facultyId: Int?, onDone: (Boolean) -> Unit) {
        _uiState.update { it.copy(actionInProgress = true, actionError = null) }
        viewModelScope.launch {
            when (val result = userRepo.updateStudentFaculty(id, universityId, facultyId)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(actionInProgress = false) }
                    reloadStudentsQuietly()
                    onDone(true)
                }
                is Outcome.Failure -> {
                    _uiState.update { it.copy(actionInProgress = false, actionError = result.message) }
                    onDone(false)
                }
            }
        }
    }

    // --- Managers ---
    fun loadManagers() {
        _uiState.update { it.copy(managersLoading = true, managersError = null) }
        viewModelScope.launch { fetchManagers() }
    }

    /** Pull-to-refresh — keeps the existing list visible, shows only the spinner. */
    fun refreshManagers() {
        _uiState.update { it.copy(managersRefreshing = true, managersError = null) }
        viewModelScope.launch { fetchManagers() }
    }

    private suspend fun fetchManagers() {
        when (val result = userRepo.listManagers()) {
            is Outcome.Success -> _uiState.update { it.copy(managersLoading = false, managersRefreshing = false, managers = result.data) }
            is Outcome.Failure -> _uiState.update { it.copy(managersLoading = false, managersRefreshing = false, managersError = result.message) }
        }
    }

    /** Re-fetches after a mutation without re-showing the skeleton over an already-populated list. */
    private fun reloadManagersQuietly() {
        if (_uiState.value.managers.isEmpty()) loadManagers() else refreshManagers()
    }

    fun createManager(facultyId: Int, email: String, firstName: String, lastName: String, password: String, onDone: (Boolean) -> Unit) {
        _uiState.update { it.copy(actionInProgress = true, actionError = null) }
        viewModelScope.launch {
            when (val result = userRepo.createManager(facultyId, email, firstName, lastName, password)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(actionInProgress = false) }
                    reloadManagersQuietly()
                    onDone(true)
                }
                is Outcome.Failure -> {
                    _uiState.update { it.copy(actionInProgress = false, actionError = result.message) }
                    onDone(false)
                }
            }
        }
    }

    fun updateManager(id: Int, firstName: String?, lastName: String?, email: String?, onDone: (Boolean) -> Unit) {
        _uiState.update { it.copy(actionInProgress = true, actionError = null) }
        viewModelScope.launch {
            when (val result = userRepo.updateManager(id, firstName, lastName, email, null)) {
                is Outcome.Success -> {
                    _uiState.update { it.copy(actionInProgress = false) }
                    reloadManagersQuietly()
                    onDone(true)
                }
                is Outcome.Failure -> {
                    _uiState.update { it.copy(actionInProgress = false, actionError = result.message) }
                    onDone(false)
                }
            }
        }
    }

    fun toggleManagerActive(id: Int, isActive: Boolean) {
        viewModelScope.launch {
            when (val result = userRepo.activateManager(id, isActive)) {
                is Outcome.Success -> reloadManagersQuietly()
                is Outcome.Failure -> _uiState.update { it.copy(actionError = result.message) }
            }
        }
    }

    fun resetManagerPassword(id: Int) {
        viewModelScope.launch {
            when (val result = userRepo.resetManagerPassword(id)) {
                is Outcome.Success -> _uiState.update { it.copy(resetPasswordResult = result.data.temporaryPassword) }
                is Outcome.Failure -> _uiState.update { it.copy(actionError = result.message) }
            }
        }
    }

    fun dismissResetPasswordResult() = _uiState.update { it.copy(resetPasswordResult = null) }

    fun deleteManager(id: Int, onDone: (Boolean) -> Unit) {
        viewModelScope.launch {
            when (val result = userRepo.deleteManager(id)) {
                is Outcome.Success -> {
                    reloadManagersQuietly()
                    onDone(true)
                }
                is Outcome.Failure -> {
                    _uiState.update { it.copy(actionError = result.message) }
                    onDone(false)
                }
            }
        }
    }

    fun clearActionError() = _uiState.update { it.copy(actionError = null) }
}
