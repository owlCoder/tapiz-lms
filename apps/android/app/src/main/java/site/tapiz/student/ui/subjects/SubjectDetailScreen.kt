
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
import androidx.compose.ui.zIndex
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
        contentPadding = androidx.compose.foundation.layout.PaddingValues(top = 52.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = subjectName, subtitle = state.subtitle.ifBlank { null }, modifier = Modifier.padding(horizontal = 20.dp)) }

        state.error?.let { item { ErrorBanner(it, modifier = Modifier.padding(horizontal = 20.dp)) } }

        // Attendance summary — a donut + legend pinned above the tabs as the
        // at-a-glance standing (replaces the dry three-number row).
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
            // Tab bar is sticky so it stays visible as the user scrolls through
            // a long Termini list without needing to scroll back to the top.
            stickyHeader(key = "tab-bar") {
                SubjectTabBar(
                    selected = tab,
                    showQuizzes = state.quizzes.isNotEmpty(),
                    showSlots = state.slots.isNotEmpty(),
                    onSelect = { tab = it },
                    modifier = Modifier
                        .fillMaxWidth()
                        .zIndex(1f)
                        .background(AppColors.canvasTop)
                        .padding(horizontal = 20.dp, vertical = 4.dp),
                )
            }

            // Search + filter bar, pinned below the tab bar while scrolling.
            if (tab == SubjectTab.Termini && state.sessions.isNotEmpty()) {
                stickyHeader(key = "termin-controls") {
                    TerminControls(
                        query = state.terminQuery,
                        onQuery = vm::setTerminQuery,
                        types = state.sessionTypes,
                        typeFilters = state.typeFilters,
                        statusFilters = state.statusFilters,
                        onToggleType = vm::toggleTypeFilter,
                        onToggleStatus = vm::toggleStatusFilter,
                        onClear = vm::clearTerminFilters,
                        modifier = Modifier
                            .fillMaxWidth()
                            .zIndex(1f)
                            .background(AppColors.canvasTop)
                            .padding(horizontal = 20.dp),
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
                            GlassCard(modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
                                Text(
                                    "Nema termina za izabrani filter.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textMuted,
                                )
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
