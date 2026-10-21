package rs.tapizlabs.lms.ui.agenda

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.OpenInNew
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.WeekDestination
import rs.tapizlabs.lms.data.model.WeekItem
import rs.tapizlabs.lms.data.model.destination
import rs.tapizlabs.lms.data.model.localStart
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun WeekScreen(onBack: () -> Unit, onSubject: (WeekDestination.Subject) -> Unit,
    onLearning: (String, Int) -> Unit, vm: WeekViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val uri = LocalUriHandler.current
    var resumed by remember { mutableStateOf(false) }
    LifecycleResumeEffect(Unit) {
        if (resumed) vm.load(refresh = true) else resumed = true
        onPauseOrDispose { }
    }
    val locale = if (s === rs.tapizlabs.lms.ui.i18n.EnStrings) Locale.ENGLISH else Locale.forLanguageTag("sr-Latn")
    val grouped = remember(state.items) { state.items.groupBy { it.localStart()?.toLocalDate() } }
    Refreshable(refreshing = state.refreshing, onRefresh = { vm.load(true) }) {
        LazyColumn(
            Modifier.fillMaxSize().systemBarsPadding(), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item { StatusStylePageHeaderRow(s.weekTitle, onBack, subtitle = s.weekSubtitle) }
            if (state.loading) item { SkeletonList(4) }
            state.error?.let { message -> item { ErrorBanner(message); GlassGhostButton(s.actionRetry, { vm.load(true) }, icon = Icons.Outlined.Refresh) } }
            if (!state.loading && state.items.isEmpty() && state.error == null) item { EmptyState(s.weekEmptyTitle, s.weekEmptySubtitle, Icons.Outlined.DateRange) }
            grouped.forEach { (day, rows) ->
                item(key = "day:$day") { Text(day?.format(DateTimeFormatter.ofPattern("EEEE, d. MMMM", locale)).orEmpty(), style = MaterialTheme.typography.titleSmall, color = AppColors.textSecondary, modifier = Modifier.padding(top = 12.dp)) }
                items(rows, key = { it.id }) { row ->
                    val destination = row.destination()
                    GlassCard(onClick = destination?.let { { when (it) {
                        is WeekDestination.Subject -> onSubject(it)
                        is WeekDestination.Learning -> onLearning(it.mode, it.subjectId)
                        is WeekDestination.Web -> uri.openUri(it.url)
                    } } }, contentPadding = PaddingValues(16.dp)) {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                Icon(Icons.Outlined.Schedule, null, tint = AppColors.textMuted, modifier = Modifier.size(18.dp))
                                Text(row.localStart()?.format(DateTimeFormatter.ofPattern("HH:mm")) ?: "—", style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary)
                                Text(kindLabel(row, s), style = MaterialTheme.typography.labelMedium, color = AppColors.textSecondary, modifier = Modifier.weight(1f))
                                if (destination is WeekDestination.Web) Icon(Icons.AutoMirrored.Outlined.OpenInNew, s.weekOpenWeb, tint = AppColors.textMuted, modifier = Modifier.size(18.dp))
                            }
                            Text(row.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                            listOfNotNull(row.subjectName, row.location).filter { it.isNotBlank() }.joinToString(" · ").takeIf { it.isNotEmpty() }?.let {
                                Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                            }
                            val done = row.status in setOf("registered", "submitted", "responded")
                            StatusChip(statusLabel(row, s), if (done) ChipTone.Success else ChipTone.Neutral)
                        }
                    }
                }
            }
        }
    }
}
private fun kindLabel(i: WeekItem, s: Strings) = when (i.kind) {
    "lecture" -> s.weekLecture; "quiz" -> s.weekQuiz; "practical" -> s.weekPractical
    "form" -> s.weekForm; "exam" -> s.weekExam; else -> s.weekOfficeHours
}
private fun statusLabel(i: WeekItem, s: Strings) = when (i.status) {
    "open" -> s.weekOpen; "closed" -> s.weekClosed; "completed" -> s.weekCompleted
    "registered" -> s.weekRegistered; "submitted" -> s.weekSubmitted; "responded" -> s.weekResponded; else -> s.weekUpcoming
}
