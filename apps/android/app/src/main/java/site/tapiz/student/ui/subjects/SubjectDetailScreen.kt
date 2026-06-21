
package site.tapiz.student.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Schedule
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.AttendanceDonut
import site.tapiz.student.ui.components.ChartLegendRow
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.LocalToast
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.theme.AppColors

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

    // Measured height of the pinned panel in px → converted to dp for contentPadding.
    var pinnedHeightPx by remember { mutableIntStateOf(0) }
    val density = LocalDensity.current
    val pinnedHeightDp = with(density) { pinnedHeightPx.toDp() }

    // Gradient that matches GradientBackground so the pinned panel is invisible.
    val bgBrush = Brush.verticalGradient(listOf(AppColors.canvasTop, AppColors.canvasBottom))

    Box(modifier = Modifier.fillMaxSize()) {
        // ── Scrollable content ──────────────────────────────────────────────
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(
                top = pinnedHeightDp + 8.dp,
                bottom = 40.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            state.error?.let { item { ErrorBanner(it, modifier = Modifier.padding(horizontal = 20.dp)) } }

            if (state.loading) {
                item { SkeletonList(count = 1, modifier = Modifier.padding(horizontal = 20.dp)) }
            } else {
                item {
                    val att = state.attendance
                    GlassCard(modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp), strong = true) {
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
                                        else state.quizzes.forEach { quiz -> QuizRow(quiz, onClick = { if (quiz.status == "open") onOpenQuiz(quiz.id) }) }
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

        // ── Pinned panel (transparent-matching background, floats above list) ──
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(bgBrush)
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
                    visible = tab == SubjectTab.Termini && state.sessions.isNotEmpty(),
                    enter = expandVertically() + fadeIn(),
                    exit = shrinkVertically() + fadeOut(),
                ) {
                    TerminControls(
                        query = state.terminQuery,
                        onQuery = vm::setTerminQuery,
                        types = state.sessionTypes,
                        typeFilters = state.typeFilters,
                        statusFilters = state.statusFilters,
                        onToggleType = vm::toggleTypeFilter,
                        onToggleStatus = vm::toggleStatusFilter,
                        onClear = vm::clearTerminFilters,
                        modifier = Modifier.padding(horizontal = 20.dp),
                    )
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
