package rs.tapizlms.app.ui.assistant.attendance

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.assistant.subjects.AssistantSubjectsViewModel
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
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors

/**
 * The Attendance tab: pick a subject to manage its sessions/QR/attendance. All
 * attendance endpoints are per-subject, so this list is the entry point. Reuses
 * the shared subjects VM (active subjects only — you don't take attendance on
 * archived ones).
 */
@Composable
fun AssistantAttendancePickerScreen(
    onOpenSubject: (Subject) -> Unit,
    onShowHelp: (HelpInfo) -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var query by remember { mutableStateOf("") }
    val filtered = remember(state.active, query) {
        if (query.isBlank()) state.active
        else state.active.filter {
            it.name.contains(query, ignoreCase = true) || it.code.contains(query, ignoreCase = true)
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

            if (state.active.size > 4) {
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
            } else if (state.active.isEmpty()) {
                item {
                    EmptyState(
                        "Nema aktivnih predmeta",
                        "Prisustvo se vodi po predmetu — dodaj ili aktiviraj predmet.",
                        icon = Icons.Outlined.QrCode2,
                    )
                }
            } else if (filtered.isEmpty()) {
                item {
                    EmptyState(
                        "Nema rezultata",
                        "Nijedan predmet ne odgovara pretrazi „$query“.",
                        icon = Icons.Outlined.QrCode2,
                    )
                }
            } else {
                items(filtered, key = { it.id }) { subject ->
                    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = { onOpenSubject(subject) }) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
                            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                                Text(
                                    listOfNotNull(subject.code.ifBlank { null }, subject.academicYear.ifBlank { null }).joinToString(" · "),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textMuted,
                                    maxLines = 1,
                                )
                            }
                            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
                        }
                    }
                }
            }
        }
        StickyPageHeader(
            hazeState = hazeState,
            title = "Prisustvo",
            subtitle = "Izaberi predmet za sesije i QR",
            modifier = Modifier.align(Alignment.TopCenter),
            trailing = {
                HelpButton(onClick = {
                    onShowHelp(
                        HelpInfo(
                            "Prisustvo",
                            "Izaberi predmet, pa generiši QR kod koji studenti skeniraju, ili ručno " +
                                "evidentiraj prisustvo po sesiji. Prisustvo se vodi po predmetu.",
                        ),
                    )
                })
            },
        )
      }
    }
}
