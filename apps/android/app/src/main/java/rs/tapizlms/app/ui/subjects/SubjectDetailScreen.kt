
package rs.tapizlms.app.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.core.animateDpAsState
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
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.model.QuizSummary
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.AttendanceDonut
import rs.tapizlms.app.ui.components.ChartLegendRow
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassGhostButton
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion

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

    // Feature gating (aligned with web): materials/quizzes are plan-gated. When the
    // plan excludes them the tab shows a locked panel + upsell instead of the list.
    val entitlements = rs.tapizlms.app.ui.gating.LocalEntitlements.current
    val materialsUnlocked = entitlements.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.MATERIALS)
    val quizzesUnlocked = entitlements.hasFeature(rs.tapizlms.app.data.model.FeatureKeys.QUIZZES)
    var upsellFeature by remember { mutableStateOf<String?>(null) }

    var pinnedHeightPx by remember { mutableIntStateOf(0) }
    val density = LocalDensity.current
    val pinnedHeightDp = with(density) { pinnedHeightPx.toDp() }

    // Soft-blur the screen behind the quiz-start sheet, matching the overlay
    // backdrop language used across the app (no-op below API 31).
    val backdropBlur by animateDpAsState(
        targetValue = if (pendingQuiz != null) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "subjectBackdropBlur",
    )

    Box(modifier = Modifier.fillMaxSize()) {
      Box(modifier = Modifier.fillMaxSize().blur(backdropBlur)) {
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
                                    SubjectTab.Materijali -> when {
                                        !materialsUnlocked -> rs.tapizlms.app.ui.gating.LockedPanel(
                                            "Materijali nisu u tvom planu",
                                            "Nadogradnja se obavlja na tapiz.site.",
                                            onUpsell = { upsellFeature = rs.tapizlms.app.data.model.FeatureKeys.MATERIALS },
                                        )
                                        state.materials.isEmpty() -> EmptyState("Još uvek nema materijala", "Asistent još nije objavio materijale za ovaj predmet.", icon = Icons.Outlined.Description)
                                        else -> state.materials.forEach { material -> MaterialRow(material = material, downloading = state.downloading, onDownload = vm::downloadAttachment) }
                                    }
                                    SubjectTab.Kvizovi -> when {
                                        !quizzesUnlocked -> rs.tapizlms.app.ui.gating.LockedPanel(
                                            "Kvizovi nisu u tvom planu",
                                            "Nadogradnja se obavlja na tapiz.site.",
                                            onUpsell = { upsellFeature = rs.tapizlms.app.data.model.FeatureKeys.QUIZZES },
                                        )
                                        state.quizzes.isEmpty() -> EmptyState("Nema kvizova", "Za ovaj predmet trenutno nema kvizova.", icon = Icons.Outlined.Quiz)
                                        else -> state.quizzes.forEach { quiz -> QuizRow(quiz, onClick = { if (quiz.status == "open") pendingQuiz = quiz }) }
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

        // ── Quiz start confirmation sheet (canonical overlay chrome) ──
        SheetOverlay(
            visible = pendingQuiz != null,
            title = "Pokreni kviz",
            onDismiss = { pendingQuiz = null },
            heightFraction = null,
        ) {
            pendingQuiz?.let { quiz ->
                QuizStartSheet(
                    quiz = quiz,
                    onCancel = { pendingQuiz = null },
                    onConfirm = { pendingQuiz = null; onOpenQuiz(quiz.id) },
                )
            }
        }

        // Upsell for a tab whose feature isn't in the plan (materials/quizzes).
        rs.tapizlms.app.ui.gating.UpsellSheet(featureKey = upsellFeature, onDismiss = { upsellFeature = null })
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
            .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Quiz, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
            Text(quiz.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary, maxLines = 2, modifier = Modifier.weight(1f))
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
            GlassGhostButton(text = "Odustani", onClick = onCancel, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
            GlassButton(text = "Pokreni", onClick = onConfirm, icon = Icons.Outlined.Check, modifier = Modifier.weight(1f))
        }
    }
}
