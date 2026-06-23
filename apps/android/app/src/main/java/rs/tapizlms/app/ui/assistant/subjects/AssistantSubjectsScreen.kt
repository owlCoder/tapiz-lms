package rs.tapizlms.app.ui.assistant.subjects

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
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.components.ChipTone
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.InlineSearchField
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.ui.components.StickyPageHeader
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SegmentTab
import rs.tapizlms.app.ui.components.SegmentedTabs
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StatusChip
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantSubjectsScreen(
    onOpenSubject: (Subject) -> Unit,
    onShowHelp: (HelpInfo) -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var tab by rememberSaveable { mutableIntStateOf(0) }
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

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
      Box(Modifier.fillMaxSize()) {
        // Own (screen-local) haze source so the sticky header can frost-blur the
    // list: on these tab routes the scaffold already tags the NavHost as a
    // source for the chrome state, and a header inside that subtree can't sample
    // itself — a dedicated local state keeps the header a sibling of its source.
    val hazeState = remember { HazeState() }
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(hazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 148.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            item {
                SegmentedTabs(
                    tabs = listOf(
                        SegmentTab("Aktivni", Icons.AutoMirrored.Outlined.MenuBook, state.active.size),
                        SegmentTab("Arhivirani", Icons.Outlined.Archive, state.archived.size),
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
                        placeholder = "Pretraži predmete",
                    )
                }
            }

            if (state.loading) {
                item { SkeletonList(count = 4) }
            } else if (list.isEmpty()) {
                item {
                    EmptyState(
                        if (showArchived) "Nema arhiviranih predmeta" else "Nema aktivnih predmeta",
                        if (showArchived) "Arhivirani predmeti će se ovde pojaviti." else "Predmeti koje vodiš pojaviće se ovde.",
                        icon = Icons.Outlined.Info,
                    )
                }
            } else if (filtered.isEmpty()) {
                item {
                    EmptyState(
                        "Nema rezultata",
                        "Nijedan predmet ne odgovara pretrazi „$query“.",
                        icon = Icons.Outlined.Info,
                    )
                }
            } else {
                items(filtered, key = { it.id }) { subject ->
                    AssistantSubjectCard(subject) { onOpenSubject(subject) }
                }
            }
        }
        StickyPageHeader(
            hazeState = hazeState,
            title = "Predmeti",
            subtitle = "Tvoji predmeti i studenti",
            modifier = Modifier.align(Alignment.TopCenter),
            trailing = {
                HelpButton(onClick = {
                    onShowHelp(
                        HelpInfo(
                            "Predmeti",
                            "Prebacuj između aktivnih i arhiviranih predmeta. Dodirni predmet za " +
                                "roster, prisustvo, poene i analitiku. Koristi pretragu da brzo nađeš predmet.",
                        ),
                    )
                })
            },
        )
      }
    }
}

@Composable
private fun AssistantSubjectCard(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(48.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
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
                    maxLines = 1,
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
                )
            }
            Spacer(Modifier.size(8.dp))
            if (subject.isActive) StatusChip("Aktivan", ChipTone.Success)
            else StatusChip("Arhiviran", ChipTone.Muted)
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 6.dp).size(20.dp),
            )
        }
    }
}
