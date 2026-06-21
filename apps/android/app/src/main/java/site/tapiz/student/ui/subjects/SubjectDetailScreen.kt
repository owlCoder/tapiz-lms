package site.tapiz.student.ui.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import android.widget.Toast
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.EventNote
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.core.DateFormat
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MaterialAttachment
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.FilterChip
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors

@Composable
fun SubjectDetailScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    onOpenQuiz: (Int) -> Unit,
    vm: SubjectDetailViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(subjectId) { vm.load(subjectId) }

    // Surface download success/failure as a brief toast, then clear it.
    val context = LocalContext.current
    LaunchedEffect(state.message) {
        state.message?.let {
            Toast.makeText(context, it, Toast.LENGTH_SHORT).show()
            vm.consumeMessage()
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = subjectName, subtitle = state.subtitle.ifBlank { null }) }

        state.error?.let { item { ErrorBanner(it) } }

        // Attendance summary
        item { SectionHeader("Prisustvo", Icons.Outlined.CheckCircle) }
        if (state.loading) {
            item { SkeletonList(count = 1) }
        } else {
            item {
                val att = state.attendance
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    if (att == null) {
                        Text("Nema podataka o prisustvu.", color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
                    } else {
                        Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Stat("Prisutan", att.attendedCount.toString(), AppColors.mint, Icons.Outlined.CheckCircle, Modifier.weight(1f))
                            Stat("Izostao", att.missedCount.toString(), AppColors.coral, Icons.Outlined.Close, Modifier.weight(1f))
                            Stat("Ukupno", att.totalSessions.toString(), AppColors.primary, Icons.Outlined.EventNote, Modifier.weight(1f))
                        }
                    }
                }
            }
        }

        // Sessions / termini
        if (!state.loading && state.sessions.isNotEmpty()) {
            item { SectionHeader("Termini", Icons.Outlined.EventNote) }
            item {
                TerminFilters(
                    types = state.sessionTypes,
                    typeFilter = state.typeFilter,
                    statusFilter = state.statusFilter,
                    onType = vm::setTypeFilter,
                    onStatus = vm::setStatusFilter,
                )
            }
            val visible = state.filteredSessions
            if (visible.isEmpty()) {
                item {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        Text(
                            "Nema termina za izabrani filter.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )
                    }
                }
            } else {
                items(visible, key = { "session-${it.sessionId}" }) { session ->
                    SessionRow(session)
                }
            }
        }

        // Materials
        item { SectionHeader("Materijali", Icons.Outlined.FolderOpen) }
        when {
            state.loading -> item { SkeletonList(count = 3) }
            state.materials.isEmpty() -> item { EmptyState("Još uvek nema materijala", "Asistent još nije objavio materijale za ovaj predmet.") }
            else -> items(state.materials, key = { it.id }) { material ->
                MaterialRow(
                    material = material,
                    downloading = state.downloading,
                    onDownload = vm::downloadAttachment,
                )
            }
        }

        // Quizzes — only shown when the subject has visible quizzes.
        if (!state.loading && state.quizzes.isNotEmpty()) {
            item { SectionHeader("Kvizovi", Icons.Outlined.Quiz) }
            items(state.quizzes, key = { "quiz-${it.id}" }) { quiz ->
                QuizRow(quiz, onClick = { if (quiz.status == "open") onOpenQuiz(quiz.id) })
            }
        }

        // Office hours / consultations — only shown when slots exist.
        if (!state.loading && state.slots.isNotEmpty()) {
            item { SectionHeader("Konsultacije", Icons.Outlined.Schedule) }
            items(state.slots, key = { "slot-${it.id}" }) { slot ->
                SlotRow(
                    slot = slot,
                    booked = slot.id in state.bookedSlotIds,
                    busy = slot.id in state.bookingSlotIds,
                    onToggle = { vm.toggleBooking(slot) },
                )
            }
        }
    }
}

/**
 * Filter controls for the Termini list: a status row (all / present / absent)
 * and a horizontally scrollable session-type row. Type chips appear only when a
 * subject actually has more than one type, to avoid a redundant single chip.
 */
@Composable
private fun TerminFilters(
    types: List<String>,
    typeFilter: String?,
    statusFilter: TerminFilter,
    onType: (String?) -> Unit,
    onStatus: (TerminFilter) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip("Svi", statusFilter == TerminFilter.All) { onStatus(TerminFilter.All) }
            FilterChip("Prisutan", statusFilter == TerminFilter.Present) { onStatus(TerminFilter.Present) }
            FilterChip("Izostao", statusFilter == TerminFilter.Absent) { onStatus(TerminFilter.Absent) }
        }
        if (types.size > 1) {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item { FilterChip("Svi tipovi", typeFilter == null) { onType(null) } }
                items(types, key = { it }) { type ->
                    FilterChip(type, typeFilter == type) { onType(type) }
                }
            }
        }
    }
}

@Composable
private fun SessionRow(session: SessionRow) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text("#${session.sessionNumber}", color = AppColors.primary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                // Title = the session type ("Računarske vežbe", "Predavanja", …).
                Text(
                    session.sessionType?.takeIf { it.isNotBlank() } ?: "Termin ${session.sessionNumber}",
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                )
                // Subtitle = when the student was actually recorded (date + time),
                // making the entry real evidence rather than a placeholder.
                val stamp = DateFormat.dateTime(session.recordedAt)
                if (stamp.isNotBlank()) {
                    Text(
                        if (session.attended) "Evidentiran · $stamp" else stamp,
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                    )
                }
            }
            // Mirror the attendance status so the student sees, per termin, whether
            // their presence was recorded.
            if (session.attended) StatusChip("Prisutan", ChipTone.Success)
            else StatusChip("Izostao", ChipTone.Danger)
        }
    }
}

@Composable
private fun QuizRow(quiz: site.tapiz.student.data.model.QuizSummary, onClick: () -> Unit) {
    val open = quiz.status == "open"
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = if (open) onClick else null) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Quiz, contentDescription = null, tint = AppColors.primary) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(quiz.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
                Text(
                    "${quiz.questionCount} pitanja" + (quiz.durationMinutes?.let { " · $it min" } ?: ""),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            StatusChip(if (open) "Otvoren" else "Zatvoren", if (open) ChipTone.Success else ChipTone.Muted)
        }
    }
}

@Composable
private fun SlotRow(
    slot: site.tapiz.student.data.model.OfficeHoursSlot,
    booked: Boolean,
    busy: Boolean,
    onToggle: () -> Unit,
) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Schedule, contentDescription = null, tint = AppColors.primary) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(formatSlotTime(slot.startsAt, slot.endsAt), style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                val sub = listOfNotNull(
                    slot.location.takeIf { it.isNotBlank() },
                    "${slot.bookingCount}/${slot.maxBookings} mesta".takeIf { slot.maxBookings > 0 },
                ).joinToString(" · ")
                if (sub.isNotBlank()) {
                    Text(sub, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, maxLines = 1)
                }
            }
            // Booked → cancel; free & not full → book; full → disabled chip.
            when {
                busy -> CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                booked -> SlotAction("Otkaži", Icons.Outlined.Close, AppColors.coral, onToggle)
                slot.isFull -> StatusChip("Popunjeno", ChipTone.Muted)
                else -> SlotAction("Prijavi se", Icons.Outlined.Check, AppColors.primary, onToggle)
            }
        }
    }
}

@Composable
private fun SlotAction(text: String, icon: androidx.compose.ui.graphics.vector.ImageVector, color: Color, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(color.copy(alpha = 0.12f))
            .clickableNoRipple(onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(16.dp))
        Spacer(Modifier.size(4.dp))
        Text(text, style = MaterialTheme.typography.labelLarge, color = color, fontWeight = FontWeight.SemiBold)
    }
}

/** "Pon 21.06. 10:00–11:00" from ISO timestamps; tolerant of missing time. */
private fun formatSlotTime(startsAt: String?, endsAt: String?): String {
    val start = startsAt ?: return "Termin"
    val date = start.take(10).split("-").let { if (it.size == 3) "${it[2]}.${it[1]}." else start.take(10) }
    val from = start.drop(11).take(5)
    val to = endsAt?.drop(11)?.take(5)
    val time = listOfNotNull(from.takeIf { it.length == 5 }, to?.takeIf { it.length == 5 }).joinToString("–")
    return listOf(date, time).filter { it.isNotBlank() }.joinToString(" ")
}

@Composable
private fun Stat(
    label: String,
    value: String,
    color: Color,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            modifier = Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(color.copy(alpha = 0.14f)),
            contentAlignment = Alignment.Center,
        ) { Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(18.dp)) }
        Spacer(Modifier.size(8.dp))
        Text(value, style = MaterialTheme.typography.headlineSmall, color = color, fontWeight = FontWeight.Bold)
        Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
    }
}

@Composable
private fun MaterialRow(
    material: Material,
    downloading: Set<Int>,
    onDownload: (MaterialAttachment) -> Unit,
) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.Description, contentDescription = null, tint = AppColors.primary) }
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text(material.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                    material.description?.takeIf { it.isNotBlank() }?.let {
                        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 2)
                    }
                }
            }
            // Each attachment is a tappable download row.
            material.attachments.forEach { att ->
                AttachmentRow(
                    att = att,
                    isDownloading = att.id in downloading,
                    onClick = { onDownload(att) },
                )
            }
        }
    }
}

@Composable
private fun AttachmentRow(att: MaterialAttachment, isDownloading: Boolean, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 10.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .clickableNoRipple { if (!isDownloading) onClick() }
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.AttachFile, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
        Column(Modifier.padding(start = 10.dp).weight(1f)) {
            Text(
                att.fileName.ifBlank { "Prilog" },
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                maxLines = 1,
            )
            att.sizeBytes?.let {
                Text(formatBytes(it), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
        }
        if (isDownloading) {
            CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
        } else {
            Icon(Icons.Outlined.Download, contentDescription = "Preuzmi", tint = AppColors.textMuted, modifier = Modifier.size(20.dp))
        }
    }
}

/** Human-readable file size. */
private fun formatBytes(bytes: Long): String = when {
    bytes >= 1_048_576 -> "%.1f MB".format(bytes / 1_048_576.0)
    bytes >= 1024 -> "%.0f KB".format(bytes / 1024.0)
    else -> "$bytes B"
}
