package rs.tapizlms.app.ui.assistant.dashboard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.Class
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.assistant.subjects.AssistantSubjectsViewModel
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.PageHeader
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Assistant home: a top bar with the account avatar, a greeting, quick stats
 * (active / archived subjects + total enrolled), the attendance shortcut, and a
 * searchable list of subjects (tap → detail). Reuses [AssistantSubjectsViewModel]'s
 * cached lists — the dashboard and the Subjects tab hit the same repository cache
 * (separate ViewModel instances, one shared cache), so no duplicate network load.
 */
@Composable
fun AssistantDashboardScreen(
    displayName: String,
    onOpenSubject: (Subject) -> Unit,
    onOpenAttendance: () -> Unit,
    onAvatar: () -> Unit,
    onShowHelp: (HelpInfo) -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var query by remember { mutableStateOf("") }

    val filtered = remember(state.active, query) {
        if (query.isBlank()) state.active
        else state.active.filter {
            it.name.contains(query, ignoreCase = true) ||
                it.code.contains(query, ignoreCase = true) ||
                it.smer.contains(query, ignoreCase = true)
        }
    }

    Box(Modifier.fillMaxSize()) {
        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 96.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                item {
                    PageHeader(
                        "Zdravo, $displayName",
                        "Tvoj asistentski pregled",
                        trailing = {
                            HelpButton(onClick = {
                                onShowHelp(
                                    HelpInfo(
                                        "Pregled",
                                        "Ovde su tvoji predmeti i brzi pristup prisustvu. Dodirni predmet za " +
                                            "detalje, roster i poene. Nalog i odjavu otvaraš avatarom gore desno.",
                                    ),
                                )
                            })
                        },
                    )
                }

                state.error?.let { item { ErrorBanner(it) } }

                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        StatCard("Aktivni", state.active.size, Icons.Outlined.Class, Modifier.weight(1f))
                        StatCard("Arhivirani", state.archived.size, Icons.Outlined.Archive, Modifier.weight(1f))
                    }
                }

                item {
                    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onOpenAttendance) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
                            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                                Text("Prisustvo i QR", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                                Text("Generiši QR i vodi prisustvo", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                            }
                            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
                        }
                    }
                }

                item {
                    Text(
                        "Moji predmeti",
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textSecondary,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(top = 4.dp),
                    )
                }

                // Search field appears once there's a list worth filtering.
                if (state.active.size > 4) {
                    item {
                        InlineSearchField(
                            value = query,
                            onValueChange = { query = it },
                            placeholder = "Pretraži predmete",
                        )
                    }
                }

                when {
                    state.loading -> item { SkeletonList(count = 3) }
                    state.active.isEmpty() -> item {
                        EmptyState(
                            "Nema aktivnih predmeta",
                            "Predmeti koje vodiš pojaviće se ovde.",
                            icon = Icons.AutoMirrored.Outlined.MenuBook,
                        )
                    }
                    filtered.isEmpty() -> item {
                        EmptyState(
                            "Nema rezultata",
                            "Nijedan predmet ne odgovara pretrazi „$query“.",
                            icon = Icons.AutoMirrored.Outlined.MenuBook,
                        )
                    }
                    else -> items(filtered, key = { it.id }) { subject ->
                        SubjectShortcut(subject, onClick = { onOpenSubject(subject) })
                    }
                }
            }
        }

        // Top bar with the account avatar — opens the profile/logout sheet.
        AppTopBar(
            userName = displayName,
            insetTop = true,
            onAvatar = onAvatar,
            modifier = Modifier.padding(horizontal = 20.dp),
        )
    }
}

@Composable
private fun SubjectShortcut(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Class, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                Text(
                    listOfNotNull(subject.code.ifBlank { null }, subject.smer.ifBlank { null }).joinToString(" · ").ifBlank { "—" },
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}

@Composable
private fun StatCard(label: String, value: Int, icon: ImageVector, modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier) {
        Column {
            Box(
                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Spacer(Modifier.height(10.dp))
            Text(value.toString(), style = MaterialTheme.typography.headlineMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
        }
    }
}
