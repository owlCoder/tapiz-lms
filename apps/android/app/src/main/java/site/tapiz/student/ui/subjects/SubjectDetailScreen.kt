package site.tapiz.student.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.core.DateFormat
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MaterialAttachment
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.AttendanceDonut
import site.tapiz.student.ui.components.ChartLegendRow
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.LocalToast
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors

@OptIn(ExperimentalFoundationApi::class, ExperimentalAnimationApi::class)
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

        // Attendance summary — a donut + legend pinned above the tabs as the
        // at-a-glance standing (replaces the dry three-number row).
        if (state.loading) {
            item { SkeletonList(count = 1) }
        } else {
            item {
                val att = state.attendance
                GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                    if (att == null) {
                        Text("Nema podataka o prisustvu.", color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
                    } else {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            AttendanceDonut(attended = att.attendedCount, missed = att.missedCount)
                            Column(
                                Modifier.padding(start = 18.dp).weight(1f),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                ChartLegendRow(AppColors.mint, "Prisutan", att.attendedCount.toString())
                                ChartLegendRow(AppColors.coral, "Izostao", att.missedCount.toString())
                                ChartLegendRow(AppColors.primary, "Ukupno", att.totalSessions.toString())
                            }
                        }
                    }
                }
            }
        }

        if (!state.loading) {
            // Icon tab bar — only offer tabs that have content (Termini/Materijali always).
            item {
                SubjectTabBar(
                    selected = tab,
                    showQuizzes = state.quizzes.isNotEmpty(),
                    showSlots = state.slots.isNotEmpty(),
                    onSelect = { tab = it },
                )
            }

            // Termini keeps its sticky search/filter header; render it outside the
            // AnimatedContent so it stays pinned while scrolling.
            if (tab == SubjectTab.Termini && state.sessions.isNotEmpty()) {
                stickyHeader {
                    TerminControls(
                        query = state.terminQuery,
                        onQuery = vm::setTerminQuery,
                        types = state.sessionTypes,
                        typeFilters = state.typeFilters,
                        statusFilters = state.statusFilters,
                        onToggleType = vm::toggleTypeFilter,
                        onToggleStatus = vm::toggleStatusFilter,
                        onClear = vm::clearTerminFilters,
                    )
                }
            }

            // Termini renders as real lazy items so a long history (e.g. 75
            // records) stays virtualised; the other tabs are short lists and get
            // the animated horizontal swap.
            if (tab == SubjectTab.Termini) {
                if (state.sessions.isEmpty()) {
                    item { EmptyState("Nema termina", "Za ovaj predmet još nema evidentiranih termina.", icon = Icons.AutoMirrored.Outlined.EventNote) }
                } else {
                    val months = state.sessionsByMonth
                    if (months.isEmpty()) {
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
                        months.forEach { (month, rows) ->
                            item(key = "month-$month") { MonthHeader(month, rows.size) }
                            items(rows, key = { "session-${it.sessionId}" }) { session ->
                                TimelineRow(session, isLast = session.sessionId == rows.last().sessionId)
                            }
                        }
                    }
                }
            } else {
                item {
                    AnimatedContent(
                        targetState = tab,
                        transitionSpec = {
                            val forward = targetState.ordinal > initialState.ordinal
                            val dir = if (forward) 1 else -1
                            (slideInHorizontally { w -> dir * w / 6 } + fadeIn())
                                .togetherWith(slideOutHorizontally { w -> -dir * w / 6 } + fadeOut())
                        },
                        label = "subjectTabSwap",
                    ) { active ->
                        Column(verticalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.fillMaxWidth()) {
                            when (active) {
                                SubjectTab.Materijali -> {
                                    if (state.materials.isEmpty()) {
                                        EmptyState("Još uvek nema materijala", "Asistent još nije objavio materijale za ovaj predmet.", icon = Icons.Outlined.Description)
                                    } else state.materials.forEach { material ->
                                        MaterialRow(material = material, downloading = state.downloading, onDownload = vm::downloadAttachment)
                                    }
                                }
                                SubjectTab.Kvizovi -> {
                                    if (state.quizzes.isEmpty()) {
                                        EmptyState("Nema kvizova", "Za ovaj predmet trenutno nema kvizova.", icon = Icons.Outlined.Quiz)
                                    } else state.quizzes.forEach { quiz ->
                                        QuizRow(quiz, onClick = { if (quiz.status == "open") onOpenQuiz(quiz.id) })
                                    }
                                }
                                SubjectTab.Konsultacije -> {
                                    if (state.slots.isEmpty()) {
                                        EmptyState("Nema konsultacija", "Trenutno nema otvorenih termina za konsultacije.", icon = Icons.Outlined.Schedule)
                                    } else state.slots.forEach { slot ->
                                        SlotRow(
                                            slot = slot,
                                            booked = slot.id in state.bookedSlotIds,
                                            busy = slot.id in state.bookingSlotIds,
                                            onToggle = { vm.toggleBooking(slot) },
                                        )
                                    }
                                }
                                SubjectTab.Termini -> Unit  // handled lazily above
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Sections of a subject, shown as an icon tab bar. */
enum class SubjectTab(val label: String, val icon: ImageVector) {
    Termini("Termini", Icons.AutoMirrored.Outlined.EventNote),
    Materijali("Materijali", Icons.Outlined.Description),
    Kvizovi("Kvizovi", Icons.Outlined.Quiz),
    Konsultacije("Konsultacije", Icons.Outlined.Schedule),
}

/**
 * Segmented icon tab bar. Visually distinct from the round filter pills: a single
 * surface holding equal segments, the selected one filled with the soft accent
 * and primary icon+label. Quizzes/consultations segments appear only when present.
 */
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
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(AppColors.cardSubtle)
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        tabs.forEach { t ->
            val active = t == selected
            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (active) AppColors.accentSoft else Color.Transparent)
                    .clickableNoRipple { onSelect(t) }
                    .padding(vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(3.dp),
            ) {
                Icon(
                    t.icon,
                    contentDescription = t.label,
                    tint = if (active) AppColors.primary else AppColors.textMuted,
                    modifier = Modifier.size(18.dp),
                )
                Text(
                    t.label,
                    style = MaterialTheme.typography.labelSmall,
                    color = if (active) AppColors.primary else AppColors.textMuted,
                    fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                    maxLines = 1,
                )
            }
        }
    }
}

/** A month group header inside the Termini timeline. */
@Composable
private fun MonthHeader(month: String, count: Int) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 2.dp, bottom = 2.dp)) {
        Text(
            month.replaceFirstChar { it.uppercase() },
            style = MaterialTheme.typography.labelLarge,
            color = AppColors.textSecondary,
            fontWeight = FontWeight.SemiBold,
        )
        Spacer(Modifier.size(8.dp))
        Box(modifier = Modifier.size(4.dp).clip(RoundedCornerShape(50)).background(AppColors.textMuted))
        Spacer(Modifier.size(8.dp))
        Text("$count", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
    }
}

/**
 * Search + multi-select filter controls for the Termini list, pinned as a sticky
 * header: a free-text field and a single wrapped row of toggle chips (status +
 * session types). Sits on the canvas colour so list rows don't show through.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TerminControls(
    query: String,
    onQuery: (String) -> Unit,
    types: List<String>,
    typeFilters: Set<String>,
    statusFilters: Set<TerminStatus>,
    onToggleType: (String) -> Unit,
    onToggleStatus: (TerminStatus) -> Unit,
    onClear: () -> Unit,
) {
    val anyActive = typeFilters.isNotEmpty() || statusFilters.isNotEmpty()
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(AppColors.canvasTop)
            .padding(bottom = 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        SearchField(value = query, onValueChange = onQuery, placeholder = "Pretraži termine…")
        // One wrapped row: status facets + type facets, each independently toggled.
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            TerminStatus.entries.forEach { s ->
                ToggleChip(s.label, s in statusFilters) { onToggleStatus(s) }
            }
            types.forEach { type ->
                ToggleChip(type, type in typeFilters) { onToggleType(type) }
            }
            if (anyActive) {
                ToggleChip("Poništi", selected = false, isClear = true) { onClear() }
            }
        }
    }
}

/** A toggle filter pill (multi-select). Selected = filled accent; clear = subtle. */
@Composable
private fun ToggleChip(label: String, selected: Boolean, isClear: Boolean = false, onClick: () -> Unit) {
    val c = AppColors
    val bg = when {
        isClear -> Color.Transparent
        selected -> c.primary
        else -> c.cardSubtle
    }
    val fg = when {
        isClear -> c.textMuted
        selected && c.isDark -> Color.Black
        selected -> Color.White
        else -> c.textSecondary
    }
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .then(if (!selected || isClear) Modifier.border(1.dp, c.stroke, RoundedCornerShape(50)) else Modifier)
            .clickableNoRipple(onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (selected && !isClear) {
            Icon(Icons.Outlined.Check, contentDescription = null, tint = fg, modifier = Modifier.size(14.dp))
            Spacer(Modifier.size(5.dp))
        }
        Text(label, color = fg, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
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

/**
 * One Termini entry as a timeline row: a left rail with a node dot (mint=present,
 * coral=absent) and a connector line spanning the row, then the session card.
 * The Row uses IntrinsicSize.Min so the rail stretches to the card's height.
 */
@Composable
private fun TimelineRow(session: SessionRow, isLast: Boolean) {
    val nodeColor = if (session.attended) AppColors.mint else AppColors.coral
    val railColor = AppColors.stroke
    Row(modifier = Modifier.fillMaxWidth().height(androidx.compose.foundation.layout.IntrinsicSize.Min)) {
        // Rail: a centered vertical line drawn behind a node dot.
        Box(
            modifier = Modifier
                .width(24.dp)
                .fillMaxSize()
                .drawBehind {
                    val x = this.size.width / 2
                    val nodeY = 22.dp.toPx() + 5.dp.toPx()  // card vertical pad + half node
                    // Connector up to the previous row (always; a stub at the very
                    // top reads fine for in-month continuity).
                    drawLine(
                        color = railColor,
                        start = Offset(x, 0f),
                        end = Offset(x, nodeY),
                        strokeWidth = 2.dp.toPx(),
                    )
                    // Connector down to the next row (omit on the last entry).
                    if (!isLast) {
                        drawLine(
                            color = railColor,
                            start = Offset(x, nodeY),
                            end = Offset(x, this.size.height),
                            strokeWidth = 2.dp.toPx(),
                        )
                    }
                },
            contentAlignment = Alignment.TopCenter,
        ) {
            Box(
                modifier = Modifier
                    .padding(top = 22.dp)
                    .size(10.dp)
                    .clip(RoundedCornerShape(50))
                    .background(nodeColor),
            )
        }
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f).padding(vertical = 5.dp)) {
            SessionCard(session)
        }
    }
}

@Composable
private fun SessionCard(session: SessionRow) {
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
                // Subtitle = when the student was actually recorded (date + time).
                val stamp = DateFormat.dateTime(session.recordedAt)
                if (stamp.isNotBlank()) {
                    Text(
                        if (session.attended) "Evidentiran · $stamp" else stamp,
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                    )
                }
            }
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
private fun SlotAction(text: String, icon: ImageVector, color: Color, onClick: () -> Unit) {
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
