
package site.tapiz.student.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.QuizSummary
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.AttendanceDonut
import site.tapiz.student.ui.components.ChartLegendRow
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.LocalToast
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion

@OptIn(ExperimentalAnimationApi::class)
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

    val toast = LocalToast.current
    LaunchedEffect(state.message) {
        state.message?.let { toast.info(it); vm.consumeMessage() }
    }

    var tab by rememberSaveable(subjectId) { mutableStateOf(SubjectTab.Termini) }
    var pendingQuiz by remember { mutableStateOf<QuizSummary?>(null) }

    var pinnedHeightPx by remember { mutableIntStateOf(0) }
    val density = LocalDensity.current
    val pinnedHeightDp = with(density) { pinnedHeightPx.toDp() }

    Box(modifier = Modifier.fillMaxSize()) {
        // List is offset down by pinned panel height so it starts below the panel,
        // never sliding behind it — no background needed on the panel itself.
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(top = pinnedHeightDp),
            contentPadding = PaddingValues(top = 8.dp, bottom = 40.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            state.error?.let { item { ErrorBanner(it, modifier = Modifier.padding(horizontal = 20.dp)) } }

            if (state.loading) {
                item { SkeletonList(count = 3, modifier = Modifier.padding(horizontal = 20.dp)) }
            }

            if (!state.loading) {
                if (tab == SubjectTab.Termini) {
                    if (state.sessions.isEmpty()) {
                        item { EmptyState("Nema termina", "Za ovaj predmet još nema evidentiranih termina.", icon = Icons.AutoMirrored.Outlined.EventNote) }
                    } else {
                        val months = state.sessionsByMonth
                        if (months.isEmpty()) {
                            item {
                                GlassCard(modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
                                    Text("Nema termina za izabrani filter.", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                                }
                            }
                        } else {
                            months.forEach { (month, rows) ->
                                item(key = "month-$month") { MonthHeader(month, rows.size, modifier = Modifier.padding(horizontal = 20.dp)) }
                                items(rows, key = { "session-${it.sessionId}" }) { session ->
                                    TimelineRow(session, isLast = session.sessionId == rows.last().sessionId, modifier = Modifier.padding(horizontal = 20.dp))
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
                            Column(verticalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
                                when (active) {
                                    SubjectTab.Materijali -> {
                                        if (state.materials.isEmpty()) EmptyState("Još uvek nema materijala", "Asistent još nije objavio materijale za ovaj predmet.", icon = Icons.Outlined.Description)
                                        else state.materials.forEach { material -> MaterialRow(material = material, downloading = state.downloading, onDownload = vm::downloadAttachment) }
                                    }
                                    SubjectTab.Kvizovi -> {
                                        if (state.quizzes.isEmpty()) EmptyState("Nema kvizova", "Za ovaj predmet trenutno nema kvizova.", icon = Icons.Outlined.Quiz)
                                        else state.quizzes.forEach { quiz -> QuizRow(quiz, onClick = { if (quiz.status == "open") pendingQuiz = quiz }) }
                                    }
                                    SubjectTab.Konsultacije -> {
                                        if (state.slots.isEmpty()) EmptyState("Nema konsultacija", "Trenutno nema otvorenih termina za konsultacije.", icon = Icons.Outlined.Schedule)
                                        else state.slots.forEach { slot ->
                                            SlotRow(slot = slot, booked = slot.id in state.bookedSlotIds, busy = slot.id in state.bookingSlotIds, onToggle = { vm.toggleBooking(slot) })
                                        }
                                    }
                                    SubjectTab.Termini -> Unit
                                }
                            }
                        }
                    }
                }
            }
        }

        // ── Quiz start confirmation overlay ──
        AnimatedVisibility(
            visible = pendingQuiz != null,
            enter = fadeIn(Motion.enterTween(200)),
            exit = fadeOut(Motion.exitTween(180)),
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.5f))
                    .clickableNoRipple { pendingQuiz = null },
            )
        }
        AnimatedVisibility(
            visible = pendingQuiz != null,
            modifier = Modifier.align(Alignment.BottomCenter),
            enter = slideInVertically(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)),
            exit = slideOutVertically(Motion.exitTween(220)) { it } + fadeOut(Motion.exitTween(180)),
        ) {
            pendingQuiz?.let { quiz ->
                QuizStartSheet(
                    quiz = quiz,
                    onCancel = { pendingQuiz = null },
                    onConfirm = { pendingQuiz = null; onOpenQuiz(quiz.id) },
                )
            }
        }

        // ── Pinned panel — no background, root GradientBackground shows through ──
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .onSizeChanged { pinnedHeightPx = it.height }
                .padding(top = 52.dp, bottom = 8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            AppTopBar(
                onBack = onBack,
                title = subjectName,
                subtitle = state.subtitle.ifBlank { null },
                modifier = Modifier.padding(horizontal = 20.dp),
            )

            if (!state.loading) {
                SubjectTabBar(
                    selected = tab,
                    showQuizzes = state.quizzes.isNotEmpty(),
                    showSlots = state.slots.isNotEmpty(),
                    onSelect = { tab = it },
                    modifier = Modifier.padding(horizontal = 20.dp),
                )

                AnimatedVisibility(
                    visible = tab == SubjectTab.Termini,
                    enter = expandVertically() + fadeIn(),
                    exit = shrinkVertically() + fadeOut(),
                ) {
                    Column(
                        modifier = Modifier.padding(horizontal = 20.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        val att = state.attendance
                        if (att != null) {
                            GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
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
                        if (state.sessions.isNotEmpty()) {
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

@Composable
private fun QuizStartSheet(quiz: QuizSummary, onCancel: () -> Unit, onConfirm: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
            .padding(horizontal = 20.dp, vertical = 24.dp)
            .navigationBarsPadding(),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Quiz, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
            Column(Modifier.weight(1f)) {
                Text("Pokreni kviz", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                Text(quiz.title, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, maxLines = 1)
            }
        }

        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Broj pitanja", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    Text("${quiz.questionCount}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                }
                if (quiz.durationMinutes != null) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Vremenski limit", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Outlined.Timer, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(14.dp))
                            Text("${quiz.durationMinutes} min", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                        }
                    }
                }
                if (quiz.maxAttempts > 0) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Dozvoljeni pokušaji", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        Text("${quiz.maxAttempts}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                    }
                }
            }
        }

        Text(
            "Nakon pokretanja kviz odmah počinje. Uveri se da si spreman/na pre nego što nastaviš.",
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textMuted,
        )

        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            GlassButton(text = "Odustani", onClick = onCancel, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
            GlassButton(text = "Pokreni", onClick = onConfirm, icon = Icons.Outlined.Check, modifier = Modifier.weight(1f))
        }
    }
}
