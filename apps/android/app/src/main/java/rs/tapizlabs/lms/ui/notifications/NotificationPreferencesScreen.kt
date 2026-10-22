package rs.tapizlabs.lms.ui.notifications

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.ui.platform.testTag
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
    val persistedPreferences: List<NotificationPreference> = emptyList(),
) {
    val dirty: Boolean get() = preferences != persistedPreferences
}
@HiltViewModel
class NotificationPreferencesViewModel @Inject constructor(private val repo: NotificationRepository, private val auth: AuthRepository) : ViewModel() {
    private val _state = MutableStateFlow(NotificationPreferencesState())
    val state = _state.asStateFlow()
    init { load() }
    fun load() { viewModelScope.launch {
        val student = auth.role.first() == "student"
        _state.update { it.copy(loading = true, error = null, student = student, saved = false) }
        when (val result = repo.preferences()) {
            is Outcome.Success -> _state.update { it.copy(preferences = result.data, persistedPreferences = result.data) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
        if (student) when (val result = repo.snooze()) {
            is Outcome.Success -> _state.update { it.copy(snoozedUntil = result.data) }
            is Outcome.Failure -> _state.update { it.copy(error = result.message) }
        }
        _state.update { it.copy(loading = false) }
    } }
    fun toggle(row: NotificationPreference, enabled: Boolean) {
        if (_state.value.busy || _state.value.loading) return
        _state.update { it.copy(saved = false, preferences = it.preferences.map { item -> if (item.category == row.category && item.channel == row.channel) item.copy(enabled = enabled) else item }) }
    }
    fun save() {
        if (!_state.value.dirty) return
        mutate(markPreferencesSaved = true) { repo.savePreferences(_state.value.preferences) }
    }
    fun snooze(hours: Long?) = mutate {
        repo.setSnooze(hours?.let { OffsetDateTime.now().plusHours(it) }).also { result ->
            if (result is Outcome.Success) when (val current = repo.snooze()) {
                is Outcome.Success -> _state.update { it.copy(snoozedUntil = current.data) }
                is Outcome.Failure -> return@mutate current
            }
        }
    }
    private fun mutate(markPreferencesSaved: Boolean = false, action: suspend () -> Outcome<Unit>) {
        if (_state.value.busy || _state.value.loading) return
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null, saved = if (markPreferencesSaved) false else it.saved) }
            when (val result = action()) {
                is Outcome.Success -> if (markPreferencesSaved) _state.update { it.copy(saved = true, persistedPreferences = it.preferences) }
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
        Column(Modifier.fillMaxSize().systemBarsPadding()) {
            LazyColumn(Modifier.weight(1f).testTag("notification-preferences-list"), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                item { StatusStylePageHeaderRow(title = copy.title, subtitle = copy.hint, onBack = onBack) }
                state.error?.let { item { ErrorBanner(it) } }
                if (state.loading) item { SkeletonList(3) }
                else {
                    if (state.preferences.isEmpty()) item { GlassGhostButton(s.actionRetry, vm::load, icon = Icons.Outlined.Refresh) }
                    state.preferences.groupBy { it.category }.forEach { (category, rows) -> item(category) {
                        GlassCard(contentPadding = PaddingValues(16.dp)) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(labels[category] ?: category, style = MaterialTheme.typography.titleSmall, color = AppColors.textPrimary)
                                rows.forEach { row -> ExperienceToggle(if (row.channel == "EMAIL") copy.email else copy.inApp, "", row.enabled, { vm.toggle(row, it) }, enabled = !state.busy) }
                            }
                        }
                    } }
                    if (state.student) item {
                        val pausedUntil = state.snoozedUntil?.takeIf { DateFormat.isFuture(it) }
                        ContentCard {
                            SectionHeader(copy.snooze, Icons.Outlined.NotificationsPaused)
                            Text(pausedUntil?.let { "${copy.pausedUntil}: ${DateFormat.dateTime(it)}" } ?: copy.active, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                GlassGhostButton(copy.hour, { vm.snooze(1) }, modifier = Modifier.weight(1f), enabled = !state.busy, icon = Icons.Outlined.Timer)
                                GlassGhostButton(copy.day, { vm.snooze(24) }, modifier = Modifier.weight(1f), enabled = !state.busy, icon = Icons.Outlined.Today)
                            }
                            if (pausedUntil != null) GlassGhostButton(copy.resume, { vm.snooze(null) }, enabled = !state.busy, icon = Icons.Outlined.NotificationsActive)
                        }
                    }
                }
            }
            if (!state.loading && state.preferences.isNotEmpty()) {
                HorizontalDivider(color = AppColors.stroke)
                Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (state.dirty) Text(copy.unsaved, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    GlassButton(if (state.saved) copy.saved else s.actionSave, vm::save, modifier = Modifier.testTag("notification-preferences-save"), icon = if (state.saved) Icons.Outlined.Check else Icons.Outlined.Save, loading = state.busy, enabled = state.dirty && !state.busy)
                }
            }
        }
    }
}
