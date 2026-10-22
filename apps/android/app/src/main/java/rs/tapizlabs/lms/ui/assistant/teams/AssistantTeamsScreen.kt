package rs.tapizlabs.lms.ui.assistant.teams

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.material3.Icon
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.matchesSearch
import rs.tapizlabs.lms.data.model.AssistantTeam
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun AssistantTeamsScreen(initialSubjectId: Int, onBack: () -> Unit, vm: AssistantTeamsViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val t = s.teams
    val toast = LocalToast.current
    LaunchedEffect(initialSubjectId) { vm.bind(initialSubjectId) }
    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }
    LaunchedEffect(state.error) { if (state.panel in setOf("delete", "remove")) state.error?.let { toast.error(it) } }
    val team = state.team
    val dismiss = { if (!state.busy) vm.close() }
    Box(Modifier.fillMaxSize().systemBarsPadding()) {
        LazyColumn(Modifier.fillMaxSize().testTag("teams-list"), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item("header") {
                StatusStylePageHeaderRow(title = t.title, subtitle = t.hint, onBack = onBack, trailing = {
                    CircleIconButton(Icons.Outlined.Refresh, onClick = vm::refresh, contentDescription = s.quizHistory.refresh)
                })
            }
            item("subject") {
                GlassDropdown(state.subjects, state.subjects.find { it.id == state.subjectId }, { vm.selectSubject(it.id) },
                    label = { listOf(it.name, it.code, it.academicYear, it.smer).filter(String::isNotBlank).joinToString(" · ") },
                    placeholder = s.subjectFallbackLabel, enabled = !state.busy && !state.loading, modifier = Modifier.testTag("teams-subject"))
            }
            if (state.error != null && state.panel.isEmpty()) item { ErrorBanner(state.error!!) }
            when {
                state.loading -> item { SkeletonList(3) }
                state.subjectId == 0 -> item { EmptyState(s.navSubjectsTitle, t.hint, icon = Icons.Outlined.School) }
                else -> {
                    item("create") { GlassButton(t.newTeam, onClick = { vm.openName() }, icon = Icons.Outlined.Add, modifier = Modifier.fillMaxWidth().testTag("team-create")) }
                    if (state.teams.isEmpty()) item { EmptyState(t.empty, t.hint, icon = Icons.Outlined.Groups) }
                    items(state.teams, key = { it.id }) { row -> TeamCard(row, { vm.openMembers(row) }, { vm.openName(row) }, { vm.askDelete(row) }) }
                }
            }
        }
    }
    SheetOverlay(state.panel == "name", if (state.teamId == 0) t.newTeam else s.actionEdit, onDismiss = dismiss, icon = Icons.Outlined.Groups) {
        Column(Modifier.fillMaxWidth().weight(1f).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            state.error?.let { ErrorBanner(it) }
            GlassTextField(state.name, vm::name, t.name, enabled = !state.busy, modifier = Modifier.fillMaxWidth().testTag("team-name"))
            Text("${state.name.length} / 100", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
            Spacer(Modifier.weight(1f))
            GlassButton(s.actionSave, onClick = vm::saveName, enabled = state.name.isNotBlank() && !state.busy,
                loading = state.busy, icon = Icons.Outlined.Save, modifier = Modifier.fillMaxWidth().padding(bottom = 20.dp).testTag("team-save"))
        }
    }
    SheetOverlay(state.panel == "members" && team != null, team?.name.orEmpty(), onDismiss = dismiss, subtitle = t.members, icon = Icons.Outlined.Groups) {
        if (team != null) {
            LazyColumn(Modifier.weight(1f).fillMaxWidth().testTag("team-members"), contentPadding = PaddingValues(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                state.error?.let { item { ErrorBanner(it) } }
                if (team.members.isEmpty()) item { EmptyState(t.noMembers, t.hint, icon = Icons.Outlined.PeopleOutline) }
                items(team.members, key = { it.studentId }) { member ->
                    ContentCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(member.fullName, color = AppColors.textPrimary, style = MaterialTheme.typography.bodyLarge)
                                member.indexLabel?.let { Text(it, color = AppColors.textMuted, style = MaterialTheme.typography.bodySmall) }
                            }
                            CircleIconButton(Icons.Outlined.PersonRemove, onClick = { vm.askRemove(member.studentId) },
                                contentDescription = "${t.remove}: ${member.fullName}", modifier = Modifier.testTag("team-remove-${member.studentId}"))
                        }
                    }
                }
            }
            GlassButton(t.add, onClick = vm::openAdd, icon = Icons.Outlined.PersonAdd, modifier = Modifier.fillMaxWidth().padding(20.dp).testTag("team-add-open"))
        }
    }
    SheetOverlay(state.panel == "add" && team != null, t.add, onDismiss = { vm.backToMembers() }, subtitle = team?.name, showBackArrow = true, icon = Icons.Outlined.PersonAdd) {
        val available = remember(state.roster, state.teams) { state.available }
        val filtered = remember(available, state.query) { available.filter { matchesSearch(state.query, it.fullName, it.indexLabel.orEmpty()) } }
        Column(Modifier.fillMaxWidth().weight(1f).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            InlineSearchField(state.query, vm::query, t.search, modifier = Modifier.testTag("team-student-search"))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(t.selected(state.selected.size), modifier = Modifier.weight(1f), color = AppColors.textMuted, style = MaterialTheme.typography.labelLarge)
                CircleIconButton(Icons.Outlined.Refresh, onClick = { if (!state.busy) vm.loadRoster(refresh = true) }, contentDescription = s.quizHistory.refresh)
            }
            state.error?.let { ErrorBanner(it) }; state.rosterError?.let { ErrorBanner(it) }
            LazyColumn(Modifier.weight(1f).fillMaxWidth().testTag("team-available-list"), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                // Keep guidance scrollable so large text + the keyboard leave room for member rows.
                item("guidance") { Text(t.availableHint, color = AppColors.textSecondary, style = MaterialTheme.typography.bodyMedium) }
                when {
                    state.rosterLoading -> item { SkeletonList(3) }
                    filtered.isEmpty() -> item {
                        EmptyState(if (state.query.isBlank()) t.noAvailable else s.searchNoResultsTitle,
                            if (state.query.isBlank()) t.availableHint else s.searchNoResultsSubtitle, icon = Icons.Outlined.PersonSearch)
                    }
                    else -> items(filtered, key = { it.id }) { student ->
                        val selected = student.id in state.selected
                        Row(Modifier.fillMaxWidth().heightIn(min = 56.dp).testTag("team-student-${student.id}")
                            .toggleable(selected, enabled = !state.busy && (selected || state.selected.size < 200), role = Role.Checkbox, onValueChange = { vm.toggle(student.id) }).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(selected, onCheckedChange = null, enabled = !state.busy && (selected || state.selected.size < 200))
                            Column(Modifier.weight(1f).padding(start = 12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(student.fullName, style = MaterialTheme.typography.bodyLarge, color = AppColors.textPrimary)
                                student.indexLabel?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted) }
                            }
                        }
                    }
                }
            }
            GlassButton(t.add, onClick = vm::addMembers, enabled = state.selected.isNotEmpty() && !state.busy && !state.rosterLoading, loading = state.busy,
                icon = Icons.Outlined.PersonAdd, modifier = Modifier.fillMaxWidth().padding(bottom = 20.dp).testTag("team-add-save"))
        }
    }
    DestructiveConfirmationOverlay(state.panel == "delete" && team != null, t.deleteTitle, t.deleteMessage(team?.name.orEmpty()), s.actionDelete, vm::delete, dismiss, loading = state.busy)
    val member = team?.members?.find { it.studentId == state.removeId }
    DestructiveConfirmationOverlay(state.panel == "remove" && member != null, t.removeTitle, t.removeMessage(member?.fullName.orEmpty(), team?.name.orEmpty()), t.remove, vm::remove, { vm.backToMembers() }, loading = state.busy)
}

@Composable
private fun TeamCard(team: AssistantTeam, onOpen: () -> Unit, onRename: () -> Unit, onDelete: () -> Unit) {
    val s = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth().testTag("team-${team.id}"), onClick = onOpen) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(team.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        MetadataRow(Icons.Outlined.Groups, s.teams.memberCount(team.members.size), Modifier.weight(1f))
                        Icon(Icons.Outlined.ChevronRight, null, tint = AppColors.textMuted, modifier = Modifier.size(18.dp))
                    }
                }
                RowActionsMenu(listOf(RowAction(s.actionEdit, Icons.Outlined.EditNote, onRename), RowAction(s.actionDelete, Icons.Outlined.DeleteOutline, onDelete, tint = AppColors.coral)))
            }
            if (team.members.isNotEmpty()) Text(team.members.take(3).joinToString(" · ") { it.fullName }, color = AppColors.textSecondary, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
    }
}
