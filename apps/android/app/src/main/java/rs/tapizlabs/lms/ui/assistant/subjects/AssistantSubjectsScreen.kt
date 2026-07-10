package rs.tapizlabs.lms.ui.assistant.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.InlineSearchField
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.navigation.LocalTabPageHeaderHeight
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun AssistantSubjectsScreen(
    onOpenSubject: (Subject) -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val headerContentTopPadding = LocalTabPageHeaderHeight.current
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var handledInitialResume by rememberSaveable { mutableStateOf(false) }

    // Refresh on return so an archive/activate done in the detail screen is
    // reflected here immediately (the list otherwise only loads once on init).
    LifecycleResumeEffect(Unit) {
        if (handledInitialResume) vm.refresh() else handledInitialResume = true
        onPauseOrDispose { }
    }
    var query by remember { mutableStateOf("") }
    val showArchived = tab == 1
    val list = if (showArchived) state.archived else state.active
    val filtered = remember(list, query) {
        if (query.isBlank()) list
        else list.filter {
            it.name.contains(query, ignoreCase = true) ||
                it.code.contains(query, ignoreCase = true) ||
                it.smer.contains(query, ignoreCase = true)
        }
    }
    // Newest academic year first, then by subject name — same grouping as the
    // Attendance tab's subject picker, so a long subject list scans in sections
    // instead of one flat, unordered list.
    val grouped = remember(filtered) {
        filtered
            .groupBy { it.academicYear.ifBlank { strings.assistantNoAcademicYearLabel } }
            .toList()
            .sortedByDescending { (year, _) -> year }
            .map { (year, subjects) -> year to subjects.sortedBy { it.name } }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
      Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = headerContentTopPadding + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            item {
                SegmentedTabs(
                    tabs = listOf(
                        SegmentTab(strings.assistantSubjectsTabActive, Icons.AutoMirrored.Outlined.MenuBook, state.active.size),
                        SegmentTab(strings.assistantSubjectsTabArchived, Icons.Outlined.Archive, state.archived.size),
                    ),
                    selectedIndex = tab,
                    onSelect = { tab = it },
                )
            }

            // Search appears once a list is long enough to warrant filtering.
            if (list.size > 4) {
                item {
                    InlineSearchField(
                        value = query,
                        onValueChange = { query = it },
                        placeholder = strings.assistantSearchPlaceholder,
                    )
                }
            }

            if (state.loading) {
                item { SkeletonList(count = 4) }
            } else if (list.isEmpty()) {
                item {
                    EmptyState(
                        if (showArchived) strings.assistantNoArchivedSubjectsTitle else strings.assistantNoSubjectsEmptyTitle,
                        if (showArchived) strings.assistantNoArchivedSubjectsSubtitle else strings.assistantNoSubjectsYetSubtitle,
                        icon = Icons.Outlined.Info,
                    )
                }
            } else if (filtered.isEmpty()) {
                item {
                    EmptyState(
                        strings.searchNoResultsTitle,
                        strings.assistantNoResultsSubjectFormat(query),
                        icon = Icons.Outlined.Info,
                    )
                }
            } else {
                grouped.forEach { (year, subjects) ->
                    item(key = "header:$year") {
                        Text(
                            year,
                            style = MaterialTheme.typography.labelLarge,
                            color = AppColors.textMuted,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(start = 4.dp),
                        )
                    }
                    items(subjects, key = { it.id }) { subject ->
                        Box(Modifier.animateItem()) {
                            AssistantSubjectCard(subject) { onOpenSubject(subject) }
                        }
                    }
                }
            }
        }
      }
    }
}

@Composable
private fun AssistantSubjectCard(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        // No status chip here — which tab (Aktivni/Arhivirani) the card is in
        // already tells the user its status, so repeating it per-card was noise.
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    subject.code.take(2).uppercase().ifBlank { "PR" },
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.primary,
                    fontWeight = FontWeight.Bold,
                )
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    subject.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    listOfNotNull(
                        subject.code.ifBlank { null },
                        subject.academicYear.ifBlank { null },
                        subject.smer.ifBlank { null },
                    ).joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 8.dp).size(20.dp),
            )
        }
    }
}
