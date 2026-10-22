package rs.tapizlabs.lms.ui.personalization

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.gating.LockBadge
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors

private data class Tool(val id: String, val label: String, val hint: String, val icon: ImageVector)
private fun tools(assistant: Boolean, s: Strings): List<Tool> = if (assistant) listOf(
    Tool("teams", s.teams.title, s.teams.hint, Icons.Outlined.Groups),
    Tool("todos", s.assistantQuickActionTodos, s.toolsTodosHint, Icons.Outlined.CheckCircle),
    Tool("office_hours", s.assistantQuickActionOfficeHours, s.toolsOfficeHoursHint, Icons.AutoMirrored.Outlined.EventNote),
    Tool("forms", s.subjectTabForms, s.toolsFormsHint, Icons.AutoMirrored.Outlined.Assignment),
    Tool("reports", s.assistantQuickActionReports, s.toolsReportsHint, Icons.Outlined.Insights),
    Tool("academic-calendar", s.learning.calendar, s.learning.calendarHint, Icons.Outlined.CalendarMonth),
    Tool("news", s.newsTitle, s.toolsNewsHint, Icons.Outlined.Campaign),
) else listOf(
    Tool("week", s.weekTitle, s.weekSubtitle, Icons.Outlined.DateRange),
    Tool("exams", s.learning.exams, s.learning.examsHint, Icons.Outlined.Event),
    Tool("flashcards", s.learning.flashcards, s.learning.cardsHint, Icons.Outlined.Style),
    Tool("transcript", s.learning.transcript, s.learning.transcriptHint, Icons.Outlined.Description),
    Tool("subjects", s.navSubjectsTitle, s.navSubjectsSubtitle, Icons.AutoMirrored.Outlined.MenuBook),
    Tool("calendar", s.homeQuickActionCalendar, s.toolsCalendarHint, Icons.Outlined.CalendarMonth),
    Tool("academic-calendar", s.learning.calendar, s.learning.calendarHint, Icons.Outlined.CalendarMonth),
    Tool("news", s.newsTitle, s.toolsNewsHint, Icons.Outlined.Campaign),
)

/** Home keeps a few chosen destinations; the complete catalog stays one tap away. */
@Composable
fun DashboardTools(
    assistant: Boolean,
    onOpen: (String) -> Unit,
    locked: Set<String> = emptySet(),
    onOpenCatalog: () -> Unit,
    vm: ExperienceViewModel = hiltViewModel(),
) {
    val s = LocalStrings.current
    val prefs by vm.state.collectAsStateWithLifecycle()
    val catalog = tools(assistant, s)
    val pinned = prefs.pins(assistant).mapNotNull { id -> catalog.find { it.id == id } }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SectionHeader(s.toolsPinned, Icons.Outlined.PushPin) {
            if (pinned.isNotEmpty()) TextButton(onClick = onOpenCatalog) { Text(s.toolsAll, color = AppColors.link) }
        }
        if (pinned.isEmpty()) {
            GlassGhostButton(s.toolsAll, onClick = onOpenCatalog, icon = Icons.Outlined.GridView)
        } else {
            // Equal cells with wrapping labels work at narrow widths and large system text.
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.height(IntrinsicSize.Min)) {
                pinned.forEach { tool ->
                    GlassCard(
                        modifier = Modifier.weight(1f).fillMaxHeight(), onClick = { onOpen(tool.id) },
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 14.dp),
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Icon(tool.icon, null, tint = AppColors.textPrimary, modifier = Modifier.size(22.dp))
                                if (tool.id in locked) LockBadge()
                            }
                            Text(tool.label, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, maxLines = 3, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun FeatureHubOverlay(
    visible: Boolean, assistant: Boolean, onDismiss: () -> Unit, onOpen: (String) -> Unit,
    locked: Set<String> = emptySet(), vm: ExperienceViewModel = hiltViewModel(),
) {
    val s = LocalStrings.current
    val prefs by vm.state.collectAsStateWithLifecycle()
    var query by rememberSaveable { mutableStateOf("") }
    LaunchedEffect(visible) { if (!visible) query = "" }
    val filtered = tools(assistant, s).filter { rs.tapizlabs.lms.core.matchesSearch(query, it.label, it.hint) }
    BackHandler(visible, onDismiss)
    SheetOverlay(visible, s.toolsTitle, onDismiss, subtitle = s.toolsSubtitle, icon = Icons.Outlined.GridView) {
        Column(Modifier.weight(1f).imePadding().padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            InlineSearchField(query, { query = it }, s.toolsSearch)
            Text(s.toolsPinHint, color = AppColors.textSecondary, style = MaterialTheme.typography.bodyMedium)
            LazyColumn(modifier = Modifier.testTag("feature-hub-list"), verticalArrangement = Arrangement.spacedBy(8.dp), contentPadding = PaddingValues(bottom = 12.dp)) {
                if (filtered.isEmpty()) item { EmptyState(s.toolsEmptyTitle, s.toolsEmptySubtitle, icon = Icons.Outlined.Search) }
                items(filtered, key = { it.id }) { tool ->
                    GlassCard(contentPadding = PaddingValues(12.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Row(Modifier.weight(1f).testTag("tool:${tool.id}").clickableNoRipple { onOpen(tool.id) }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(tool.icon, null, tint = AppColors.textPrimary, modifier = Modifier.size(22.dp))
                                Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                                    Text(tool.label, style = MaterialTheme.typography.titleSmall, color = AppColors.textPrimary)
                                    Text(tool.hint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                                }
                                if (tool.id in locked) LockBadge()
                            }
                            val pinned = tool.id in prefs.pins(assistant)
                            IconToggleButton(checked = pinned, onCheckedChange = { vm.togglePin(tool.id, assistant) }) {
                                Icon(if (pinned) Icons.Outlined.PushPin else Icons.Outlined.Add, if (pinned) "${s.toolsUnpin}: ${tool.label}" else "${s.toolsPin}: ${tool.label}", tint = if (pinned) AppColors.textPrimary else AppColors.textMuted)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ExperienceToggle(title: String, hint: String, checked: Boolean, onChange: (Boolean) -> Unit, enabled: Boolean = true) {
    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).toggleable(value = checked, enabled = enabled, role = Role.Switch, onValueChange = onChange), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f).padding(end = 12.dp)) {
            Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
            if (hint.isNotBlank()) Text(hint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
        Switch(checked, null, enabled = enabled, colors = tapizSwitchColors())
    }
}

@Composable
fun CustomizeHomeCard(assistant: Boolean, vm: ExperienceViewModel = hiltViewModel()) {
    val s = LocalStrings.current
    val prefs by vm.state.collectAsStateWithLifecycle()
    GlassCard {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text(s.dashboardCustomizeHint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
            ExperienceToggle(s.dashboardInsights, s.dashboardInsightsHint, prefs.insights(assistant), { vm.setSection(assistant, true, it) })
            ExperienceToggle(s.dashboardActivity, s.dashboardActivityHint, prefs.activity(assistant), { vm.setSection(assistant, false, it) })
            GlassGhostButton(s.dashboardReset, onClick = { vm.resetDashboard(assistant) }, icon = Icons.Outlined.RestartAlt)
        }
    }
}
