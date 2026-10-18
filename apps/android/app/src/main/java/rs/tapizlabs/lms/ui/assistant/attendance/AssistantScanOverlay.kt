package rs.tapizlabs.lms.ui.assistant.attendance

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Tag
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.SESSION_TYPES
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Attendance action for assistants; web-login QR remains a separate settings action. */
@Composable
fun AssistantScanOverlay(visible: Boolean, onDismiss: () -> Unit, vm: AssistantScanViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    var createOpen by remember(visible, state.subjectId) { mutableStateOf(false) }
    var type by remember(visible, state.subjectId) { mutableStateOf(SESSION_TYPES.first()) }
    var number by remember(visible, state.subjectId) { mutableStateOf("") }
    val suggested = (state.sessions.filter { it.sessionType == type }.maxOfOrNull { it.sessionNumber } ?: 0) + 1
    LaunchedEffect(state.sessions, state.subjectId, type) { number = suggested.toString() }
    LaunchedEffect(visible) { if (visible) vm.open() else vm.close() }
    LaunchedEffect(state.creating, state.sessionId) { if (!state.creating && state.sessionId != null) createOpen = false }
    SheetOverlay(visible = visible, title = strings.assistantScanStudentsTitle, subtitle = strings.assistantScanRoleHint,
        onDismiss = { vm.close(); onDismiss() }, heightFraction = 0.80f, icon = Icons.Outlined.QrCodeScanner) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Column(Modifier.padding(horizontal = 20.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                GlassDropdown(options = state.subjects, selected = state.subjects.firstOrNull { it.id == state.subjectId },
                    onSelect = { vm.selectSubject(it.id) }, label = { listOf(it.name, it.academicYear).filter(String::isNotBlank).joinToString(" · ") }, placeholder = strings.assistantSubjectPlaceholder, enabled = !state.creating)
                if (state.sessions.isNotEmpty()) GlassDropdown(options = state.sessions, selected = state.sessions.firstOrNull { it.id == state.sessionId },
                    onSelect = { createOpen = false; vm.selectSession(it.id) },
                    label = { "${strings.sessionTypeLabel(it.sessionType)} · ${strings.assistantSessionNumberFormat(it.sessionNumber)}" },
                    placeholder = strings.assistantScanSessionPlaceholder, enabled = !state.creating)
                state.error?.let { ErrorBanner(it) }
                if (state.loading) Text(strings.assistantScanRosterLoading, color = AppColors.textMuted)
                GlassGhostButton(strings.assistantScanCreateSession, icon = Icons.Outlined.Add,
                    enabled = state.subjectId != null && !state.loading && !state.creating,
                    onClick = { vm.closeSession(state.sessionId); createOpen = !createOpen })
                if (state.subjectId != null && (createOpen || (!state.loading && state.sessions.isEmpty()))) {
                    Text(strings.assistantScanNoSessionsHint, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
                    GlassDropdown(options = SESSION_TYPES, selected = type, onSelect = { type = it; number = "" },
                        label = { strings.sessionTypeLabel(it) }, placeholder = strings.assistantSessionTypePlaceholder, enabled = !state.creating)
                    GlassTextField(value = number, onValueChange = { number = it.filter(Char::isDigit) },
                        label = strings.assistantSessionNumberLabel, keyboardType = KeyboardType.Number, leadingIcon = Icons.Outlined.Tag)
                    GlassButton(strings.assistantScanCreateAndSelect, icon = Icons.Outlined.Add,
                        enabled = !state.creating && (number.toIntOrNull() ?: 0) > 0,
                        loading = state.creating, onClick = { number.toIntOrNull()?.let { vm.createSession(it, type) } })
                }
            }
            if (visible && !createOpen && !state.creating) state.sessionId?.let { id ->
                AssistantScanSheetContent(sessionId = id, modifier = Modifier.weight(1f), vm = vm)
            }
        }
    }
}
