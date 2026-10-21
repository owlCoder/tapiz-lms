package rs.tapizlabs.lms.ui.notifications

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.NotificationPreference
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.data.repository.NotificationRepository
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.personalization.ExperienceToggle
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.OffsetDateTime
import javax.inject.Inject

data class NotificationPreferencesState(
    val loading: Boolean = true, val busy: Boolean = false, val student: Boolean = false,
    val error: String? = null, val saved: Boolean = false, val snoozedUntil: String? = null,
    val preferences: List<NotificationPreference> = emptyList(),
)
@HiltViewModel
class NotificationPreferencesViewModel @Inject constructor(private val repo: NotificationRepository, private val auth: AuthRepository) : ViewModel() {
    private val _state = MutableStateFlow(NotificationPreferencesState())
    val state = _state.asStateFlow()
    init { load() }
    fun load() { viewModelScope.launch {
        val student = auth.role.first() == "student"
        _state.update { it.copy(loading = true, error = null, student = student) }
        when (val result = repo.preferences()) {
            is Outcome.Success -> _state.update { it.copy(preferences = result.data) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
        if (student) when (val result = repo.snooze()) {
            is Outcome.Success -> _state.update { it.copy(snoozedUntil = result.data) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
        _state.update { it.copy(loading = false) }
    } }
    fun toggle(row: NotificationPreference, enabled: Boolean) {
        if (_state.value.busy) return
        _state.update { it.copy(saved = false, preferences = it.preferences.map { item -> if (item.category == row.category && item.channel == row.channel) item.copy(enabled = enabled) else item }) }
    }
    fun save() = mutate { repo.savePreferences(_state.value.preferences) }
    fun snooze(hours: Long?) = mutate {
        repo.setSnooze(hours?.let { OffsetDateTime.now().plusHours(it) }).also { result ->
            if (result is Outcome.Success) when (val current = repo.snooze()) {
                is Outcome.Success -> _state.update { it.copy(snoozedUntil = current.data) }
                is Outcome.Failure -> return@mutate current
            }
        }
    }
    private fun mutate(action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null, saved = false) }
            when (val result = action()) {
                is Outcome.Success -> _state.update { it.copy(saved = true) }
                is Outcome.Failure -> _state.update { it.copy(error = result.message) }
            }
            _state.update { it.copy(busy = false) }
        }
    }
}
@Composable
fun NotificationPreferencesScreen(onBack: () -> Unit, vm: NotificationPreferencesViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val copy = s.notificationPreferences
    val labels = mapOf("GENERAL" to copy.general, "GRADES" to copy.grades, "ASSIGNMENTS" to copy.assignments, "OFFICE_HOURS" to copy.officeHours, "EXAMS" to copy.exams)
    GradientBackground {
        LazyColumn(Modifier.fillMaxSize().systemBarsPadding(), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            item { StatusStylePageHeaderRow(title = copy.title, subtitle = copy.hint, onBack = onBack) }
            state.error?.let { item { ErrorBanner(it); GlassGhostButton(s.actionRetry, vm::load) } }
            if (state.loading) item { SkeletonList(3) }
            else {
                state.preferences.groupBy { it.category }.forEach { (category, rows) -> item(category) {
                    GlassCard {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(labels[category] ?: category, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                            rows.forEach { row -> ExperienceToggle(if (row.channel == "EMAIL") copy.email else copy.inApp, "", row.enabled, { vm.toggle(row, it) }) }
                        }
                    }
                } }
                item { GlassButton(if (state.saved) copy.saved else s.actionSave, vm::save, loading = state.busy, enabled = !state.busy && state.preferences.isNotEmpty()) }
                if (state.student) item {
                    GlassCard { Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(copy.snooze, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                        state.snoozedUntil?.takeIf { DateFormat.isFuture(it) }?.let { Text(DateFormat.dateTime(it), color = AppColors.textSecondary) }
                        GlassGhostButton(copy.hour, { vm.snooze(1) }, enabled = !state.busy)
                        GlassGhostButton(copy.day, { vm.snooze(24) }, enabled = !state.busy)
                        GlassGhostButton(copy.resume, { vm.snooze(null) }, enabled = !state.busy)
                    } }
                }
            }
        }
    }
}
