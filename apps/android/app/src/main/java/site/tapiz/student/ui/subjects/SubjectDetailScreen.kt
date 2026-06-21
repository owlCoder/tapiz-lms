package site.tapiz.student.ui.subjects

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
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
import site.tapiz.student.ui.components.LocalToast
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors

@OptIn(ExperimentalFoundationApi::class)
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
    val toast = LocalToast.current
    LaunchedEffect(state.message) {
        state.message?.let {
            toast.info(it)
            vm.consumeMessage()
        }
    }

    // Active section tab; remembered across recomposition but resets per subject.
    var tab by rememberSaveable(subjectId) { mutableStateOf(SubjectTab.Termini) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = subjectName, subtitle = state.subtitle.ifBlank { null }) }

        state.error?.let { item { ErrorBanner(it) } }

        // Attendance summary — pinned above the tabs as the at-a-glance standing.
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
                            Stat("Ukupno", att.totalSessions.toString(), AppColors.primary, Icons.AutoMirrored.Outlined.EventNote, Modifier.weight(1f))
                        }
                    }
                }
            }
        }

        if (!state.loading) {
            // Tab bar — only offer tabs that have content (Termini/Materijali always).
            item {
                SubjectTabBar(
                    selected = tab,
                    showQuizzes = state.quizzes.isNotEmpty(),
                    showSlots = state.slots.isNotEmpty(),
                    onSelect = { tab = it },
                )
            }

            when (tab) {
                SubjectTab.Termini -> {
                    if (state.sessions.isEmpty()) {
                        item { EmptyState("Nema termina", "Za ovaj predmet još nema evidentiranih termina.", icon = Icons.AutoMirrored.Outlined.EventNote) }
                    } else {
                        // Search + filters stay glued to the top while the list scrolls.
                        stickyHeader {
                            TerminControls(
                                query = state.terminQuery,
                                onQuery = vm::setTerminQuery,
                                types = state.sessionTypes,
                                typeFilter = state.typeFilter,
                                statusFilter = state.statusFilter,
                                onType = vm::setTypeFilter,
                                onStatus = vm::setStatusFilter,
                            )
                        }
                        val groups = state.groupedSessions
                        if (groups.isEmpty()) {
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
                            groups.forEach { (day, rows) ->
                                item(key = "day-$day") { DayHeader(day, rows.size) }
                                items(rows, key = { "session-${it.sessionId}" }) { session -> SessionRow(session) }
                            }
                        }
                    }
                }

                SubjectTab.Materijali -> {
                    if (state.materials.isEmpty()) {
                        item { EmptyState("Još uvek nema materijala", "Asistent još nije objavio materijale za ovaj predmet.", icon = Icons.Outlined.Description) }
                    } else {
                        items(state.materials, key = { it.id }) { material ->
                            MaterialRow(material = material, downloading = state.downloading, onDownload = vm::downloadAttachment)
                        }
                    }
                }

                SubjectTab.Kvizovi -> {
                    if (state.quizzes.isEmpty()) {
                        item { EmptyState("Nema kvizova", "Za ovaj predmet trenutno nema kvizova.", icon = Icons.Outlined.Quiz) }
                    } else {
                        items(state.quizzes, key = { "quiz-${it.id}" }) { quiz ->
                            QuizRow(quiz, onClick = { if (quiz.status == "open") onOpenQuiz(quiz.id) })
                        }
                    }
                }

                SubjectTab.Konsultacije -> {
                    if (state.slots.isEmpty()) {
                        item { EmptyState("Nema konsultacija", "Trenutno nema otvorenih termina za konsultacije.", icon = Icons.Outlined.Schedule) }
                    } else {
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
        }
    }
}

/** Sections of a subject, shown as a tab bar. */
enum class SubjectTab(val label: String) {
    Termini("Termini"),
    Materijali("Materijali"),
    Kvizovi("Kvizovi"),
    Konsultacije("Konsultacije"),
}

/** Horizontal pill tab bar; quizzes/consultations tabs appear only when present. */
@Composable
private fun SubjectTabBar(
    selected: SubjectTab,
    showQuizzes: Boolean,
    showSlots: Boolean,
    onSelect: (SubjectTab) -> Unit,
) {
    val tabs = SubjectTab.entries.filter {
        when (it) {
            SubjectTab.Kvizovi -> showQuizzes
            SubjectTab.Konsultacije -> showSlots
            else -> true
        }
    }
    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(tabs, key = { it.name }) { t ->
            FilterChip(t.label, t == selected) { onSelect(t) }
        }
    }
}

/** A day group header inside the Termini list. */
@Composable
private fun DayHeader(day: String, count: Int) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 2.dp)) {
        Text(day, style = MaterialTheme.typography.labelLarge, color = AppColors.textSecondary, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.size(8.dp))
        Box(modifier = Modifier.size(4.dp).clip(RoundedCornerShape(50)).background(AppColors.textMuted))
        Spacer(Modifier.size(8.dp))
        Text("$count", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
    }
}

/**
 * Search + filter controls for the Termini list, pinned as a sticky header: a
 * free-text field, a status row (all / present / absent) and a horizontally
 * scrollable session-type row. Sits on the canvas colour so list rows don't show
 * through while it's stuck to the top.
 */
@Composable
private fun TerminControls(
    query: String,
    onQuery: (String) -> Unit,
    types: List<String>,
    typeFilter: String?,
    statusFilter: TerminFilter,
    onType: (String?) -> Unit,
    onStatus: (TerminFilter) -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(AppColors.canvasTop)
            .padding(bottom = 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        SearchField(value = query, onValueChange = onQuery, placeholder = "Pretraži termine…")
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

/** Compact rounded search input used by the Termini sticky header. */
@Composable
private fun SearchField(value: String, onValueChange: (String) -> Unit, placeholder: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 12.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Search, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(8.dp))
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = true,
            textStyle = MaterialTheme.typography.bodyMedium.copy(color = AppColors.textPrimary),
            cursorBrush = SolidColor(AppColors.primary),
            modifier = Modifier.weight(1f).padding(vertical = 10.dp),
            decorationBox = { inner ->
                if (value.isEmpty()) {
                    Text(placeholder, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
                inner()
            },
        )
        if (value.isNotEmpty()) {
            Icon(
                Icons.Outlined.Close,
                contentDescription = "Obriši",
                tint = AppColors.textMuted,
                modifier = Modifier.size(18.dp).clickableNoRipple { onValueChange("") },
            )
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
