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
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Archive
import androidx.compose.material.icons.outlined.Class
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Settings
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
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.home.QuickAction
import rs.tapizlms.app.ui.home.greetingEyebrow
import rs.tapizlms.app.ui.home.todayLabel
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Assistant home — the assistant twin of the student [HomeScreen]: the same shell
 * (AppTopBar with the account avatar, eyebrow greeting + name + date), a quick-stats
 * hero, two shortcuts, and a searchable subject list. Reuses [AssistantSubjectsViewModel]'s
 * cached lists, so the dashboard and the Subjects tab share one repository cache.
 */
@Composable
fun AssistantDashboardScreen(
    displayName: String,
    onOpenSubject: (Subject) -> Unit,
    onOpenSubjects: () -> Unit,
    onOpenAttendance: () -> Unit,
    onOpenForms: () -> Unit,
    onFormsLocked: () -> Unit,
    onOpenSettings: () -> Unit,
    onAvatar: () -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val formsUnlocked = rs.tapizlms.app.ui.gating.LocalEntitlements.current.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.FORMS)
    var query by remember { mutableStateOf("") }

    val filtered = remember(state.active, query) {
        if (query.isBlank()) state.active
        else state.active.filter {
            it.name.contains(query, ignoreCase = true) ||
                it.code.contains(query, ignoreCase = true) ||
                it.smer.contains(query, ignoreCase = true)
        }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 50.dp, bottom = 116.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Top bar with the account avatar (edit-profile + logout).
            item { AppTopBar(userName = displayName, onAvatar = onAvatar) }

            // Eyebrow greeting block, exactly like the student dashboard.
            item {
                Column {
                    Text(greetingEyebrow(), style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(3.dp))
                    Text(displayName, style = MaterialTheme.typography.headlineLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(2.dp))
                    Text(todayLabel(), style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
            }

            state.error?.let { item { ErrorBanner(it) } }

            // Quick-stats hero.
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    StatCard("Aktivni", state.active.size, Icons.Outlined.Class, Modifier.weight(1f))
                    StatCard("Arhivirani", state.archived.size, Icons.Outlined.Archive, Modifier.weight(1f))
                }
            }

            // Quick actions — "Kreiraj QR" is the primary shortcut up top, then a
            // 2×2 grid for the rest.
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    CreateQrButton(onClick = vm::openQrCreate)
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        QuickAction("Predmeti", Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onOpenSubjects)
                        QuickAction("Prisustvo", Icons.Outlined.QrCode2, Modifier.weight(1f), onOpenAttendance)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        QuickAction("Forme", Icons.AutoMirrored.Outlined.Assignment, Modifier.weight(1f)) {
                            if (formsUnlocked) onOpenForms() else onFormsLocked()
                        }
                        QuickAction("Postavke", Icons.Outlined.Settings, Modifier.weight(1f), onOpenSettings)
                    }
                }
            }

            item { SectionHeader("Moji predmeti", Icons.Outlined.Group, modifier = Modifier.fillMaxWidth()) }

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

    // "Kreiraj QR" quick-create overlay: pick subject + type + number → QR.
    CreateQrOverlay(
        visible = state.qrCreateOpen,
        subjects = state.active,
        creating = state.qrCreating,
        createdQr = state.createdQr,
        onCreate = vm::createQr,
        onDismiss = vm::closeQrCreate,
    )
}

/** Prominent full-width "Kreiraj QR" shortcut for the dashboard. */
@Composable
private fun CreateQrButton(onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(AppColors.primary)
            .clickableNoRipple(onClick)
            .padding(vertical = 16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.onPrimary, modifier = Modifier.size(20.dp))
            Spacer(Modifier.size(8.dp))
            Text("Kreiraj QR", color = AppColors.onPrimary, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun SubjectShortcut(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(13.dp)).background(AppColors.accentSoft),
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
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1, fontWeight = FontWeight.SemiBold)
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
