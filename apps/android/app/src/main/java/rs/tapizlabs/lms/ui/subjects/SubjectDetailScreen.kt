
package rs.tapizlabs.lms.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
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
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Campaign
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.FeatureKeys
import rs.tapizlabs.lms.data.model.QuizSummary
import rs.tapizlabs.lms.data.model.StudentFormSummary
import rs.tapizlabs.lms.ui.gating.LocalEntitlements
import rs.tapizlabs.lms.ui.gating.LockedPanel
import rs.tapizlabs.lms.ui.gating.UpsellSheet
import rs.tapizlabs.lms.ui.components.AttendanceDonut
import rs.tapizlabs.lms.ui.components.ChartLegendRow
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.StatusStylePageHeaderRow
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.quiz.QuizHistoryViewModel
import rs.tapizlabs.lms.ui.quiz.QuizHistoryOverlay
import androidx.compose.ui.platform.testTag
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@OptIn(ExperimentalAnimationApi::class)
@Composable
fun SubjectDetailScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    onOpenQuiz: (Int) -> Unit,
    onOpenLearning: (String, Int) -> Unit,
    onOpenPosts: (Int) -> Unit,
    initialTab: String = "Termini",
    vm: SubjectDetailViewModel = hiltViewModel(),
    historyVm: QuizHistoryViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val historyState by historyVm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    LaunchedEffect(subjectId) { vm.load(subjectId) }

    val toast = LocalToast.current
    LaunchedEffect(state.message) {
        state.message?.let { toast.info(it); vm.consumeMessage() }
    }

    var tab by rememberSaveable(subjectId, initialTab) { mutableStateOf(SubjectTab.entries.find { it.name == initialTab } ?: SubjectTab.Termini) }
    LaunchedEffect(tab) {
        val mode = when (tab) {
            SubjectTab.Materijali -> "materials"
            SubjectTab.Prakticni -> "practical"
            SubjectTab.Ispiti -> "exams"
            SubjectTab.Program -> "syllabus"
            SubjectTab.Tim -> "team"
            else -> null
        }
        if (mode != null) { tab = SubjectTab.Objave; onOpenLearning(mode, subjectId) }
    }
    var pendingQuiz by remember { mutableStateOf<QuizSummary?>(null) }
    var pendingForm by remember { mutableStateOf<StudentFormSummary?>(null) }


    // Feature gating (aligned with web): materials/quizzes are plan-gated. When the
    // plan excludes them the tab shows a locked panel + upsell instead of the list.
    val entitlements = LocalEntitlements.current
    val materialsUnlocked = entitlements.hasFeature(FeatureKeys.MATERIALS)
    val quizzesUnlocked = entitlements.hasFeature(FeatureKeys.QUIZZES)
    var upsellFeature by remember { mutableStateOf<String?>(null) }

    // Soft-blur the screen behind the quiz-start sheet, matching the overlay
    // backdrop language used across the app (no-op below API 31).

    Box(modifier = Modifier.fillMaxSize()) {
      Box(modifier = Modifier.fillMaxSize().systemBarsPadding()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().testTag("subject-detail-list"),
            // Match the spacing under the header used by the tab pages, so the gap
            // between header and content is consistent across screens.
            contentPadding = PaddingValues(top = 4.dp, bottom = 40.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item(key = "header") {
                StatusStylePageHeaderRow(
                    title = subjectName,
                    subtitle = state.subtitle.ifBlank { null },
                    onBack = onBack,
                    modifier = Modifier.padding(horizontal = 20.dp).padding(bottom = 8.dp),
                )
            }

            if (!state.loading) {
                item(key = "subject-tabs") {
                    SubjectTabBar(
                        selected = tab,
                        showQuizzes = state.quizzes.isNotEmpty(),
                        showForms = state.forms.isNotEmpty(),
                        showSlots = state.slots.isNotEmpty(),
                        onSelect = {
                            when (it) {
                                SubjectTab.Objave -> onOpenPosts(subjectId)
                                SubjectTab.Materijali -> onOpenLearning("materials", subjectId)
                                SubjectTab.Prakticni -> onOpenLearning("practical", subjectId)
                                SubjectTab.Ispiti -> onOpenLearning("exams", subjectId)
                                SubjectTab.Program -> onOpenLearning("syllabus", subjectId)
                                SubjectTab.Tim -> onOpenLearning("team", subjectId)
                                else -> tab = it
                            }
                        },
                        modifier = Modifier.padding(horizontal = 20.dp),
                    )
                }
            }

            state.error?.let { item { ErrorBanner(it, modifier = Modifier.padding(horizontal = 20.dp)) } }

            if (state.loading) {
                item { SkeletonList(count = 3, modifier = Modifier.padding(horizontal = 20.dp)) }
            }

            if (!state.loading) {
                if (tab == SubjectTab.Termini) {
                    state.attendance?.let { att ->
                        item(key = "attendance-overview") {
                            GlassCard(modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp), strong = true) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    AttendanceDonut(attended = att.attendedCount, missed = att.missedCount)
                                    Column(
                                        Modifier.padding(start = 18.dp).weight(1f),
                                        verticalArrangement = Arrangement.spacedBy(10.dp),
                                    ) {
                                        ChartLegendRow(AppColors.mint, strings.attendancePresent, att.attendedCount.toString())
                                        ChartLegendRow(AppColors.coral, strings.attendanceAbsent, att.missedCount.toString())
                                        ChartLegendRow(AppColors.primary, strings.attendanceTotal, att.totalSessions.toString())
                                    }
                                }
                            }
                        }
                    }
                    if (state.sessions.isNotEmpty()) {
                        item(key = "termin-controls") {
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
                    if (state.sessions.isEmpty()) {
                        item { EmptyState(strings.terminEmptyTitle, strings.terminEmptySubtitle, icon = Icons.AutoMirrored.Outlined.EventNote) }
                    } else {
                        val months = state.sessionsByMonth
                        if (months.isEmpty()) {
                            item {
                                GlassCard(modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
                                    Text(strings.terminEmptyFiltered, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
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
                                    SubjectTab.Objave -> when {
                                        state.posts.isEmpty() -> EmptyState(strings.subjectsEmptyPostsTitle, strings.subjectsEmptyPostsSubtitle, icon = Icons.Outlined.Campaign)
                                        else -> PostsContent(posts = state.posts, downloading = state.downloading, onOpenAttachment = vm::openPostAttachment)
                                    }
                                    SubjectTab.Materijali -> when {
                                        !materialsUnlocked -> LockedPanel(
                                            strings.materialsLockedTitle,
                                            strings.materialsLockedSubtitle,
                                            onUpsell = { upsellFeature = FeatureKeys.MATERIALS },
                                        )
                                        state.materials.isEmpty() -> EmptyState(strings.subjectsEmptyMaterialsTitle, strings.subjectsEmptyMaterialsSubtitle, icon = Icons.Outlined.Description)
                                        else -> state.materials.forEach { material -> MaterialRow(material = material, downloading = state.downloading, onDownload = vm::downloadAttachment) }
                                    }
                                    SubjectTab.Kvizovi -> when {
                                        !quizzesUnlocked -> LockedPanel(
                                            strings.quizzesLockedTitle,
                                            strings.quizzesLockedSubtitle,
                                            onUpsell = { upsellFeature = FeatureKeys.QUIZZES },
                                        )
                                        state.quizzes.isEmpty() -> EmptyState(strings.subjectsEmptyQuizzesTitle, strings.subjectsEmptyQuizzesSubtitle, icon = Icons.Outlined.Quiz)
                                        else -> state.quizzes.forEach { quiz -> QuizRow(quiz, onClick = { if (quiz.status == "open") pendingQuiz = quiz }, onHistory = { historyVm.open(quiz) }) }
                                    }
                                    SubjectTab.Forme -> when {
                                        state.forms.isEmpty() -> EmptyState(strings.subjectsEmptyFormsTitle, strings.subjectsEmptyFormsSubtitle, icon = Icons.AutoMirrored.Outlined.Assignment)
                                        else -> state.forms.forEach { form -> StudentFormRow(form = form, onClick = { pendingForm = form }) }
                                    }
                                    SubjectTab.Konsultacije -> {
                                        if (state.slots.isEmpty()) EmptyState(strings.subjectsEmptyOfficeHoursTitle, strings.subjectsEmptyOfficeHoursSubtitle, icon = Icons.Outlined.Schedule)
                                        else state.slots.forEach { slot ->
                                            SlotRow(slot = slot, booked = slot.id in state.bookedSlotIds, busy = slot.id in state.bookingSlotIds, onToggle = { vm.toggleBooking(slot) })
                                        }
                                    }
                                    SubjectTab.Termini, SubjectTab.Prakticni, SubjectTab.Ispiti, SubjectTab.Program, SubjectTab.Tim -> Unit
                                }
                            }
                        }
                    }
                }
            }
        }
      }

        // ── Quiz start confirmation sheet (canonical overlay chrome) ──
        SheetOverlay(
            visible = pendingQuiz != null,
            title = strings.quizStartSheetTitle,
            onDismiss = { pendingQuiz = null },
            heightFraction = null,
            icon = Icons.Outlined.Quiz,
        ) {
            pendingQuiz?.let { quiz ->
                QuizStartSheet(
                    quiz = quiz,
                    onCancel = { pendingQuiz = null },
                    onConfirm = { pendingQuiz = null; onOpenQuiz(quiz.id) },
                )
            }
        }

        // ── Form fill / review sheet ──
        SheetOverlay(
            visible = pendingForm != null,
            title = pendingForm?.title ?: strings.formDefaultTitle,
            onDismiss = { pendingForm = null },
            heightFraction = 0.9f,
            icon = Icons.AutoMirrored.Outlined.Assignment,
        ) {
            pendingForm?.let { form ->
                StudentFormFillSheet(
                    summary = form,
                    onClose = { pendingForm = null },
                    onSubmitted = { pendingForm = null; vm.refreshForms() },
                )
            }
        }

        QuizHistoryOverlay(historyState, historyVm)

        // Upsell for a tab whose feature isn't in the plan (materials/quizzes).
        UpsellSheet(featureKey = upsellFeature, onDismiss = { upsellFeature = null })
    }
}

/**
 * Sections of a subject, shown as an icon tab bar. The display label is resolved
 * from [rs.tapizlabs.lms.ui.i18n.LocalStrings] at the call site (see
 * `SubjectDetailControls.kt`'s `subjectTabLabel`) since enum entries can't hold a
 * composable/language-dependent value.
 */
enum class SubjectTab(val icon: ImageVector) {
    Termini(Icons.AutoMirrored.Outlined.EventNote),
    Objave(Icons.Outlined.Campaign),
    Materijali(Icons.Outlined.Description),
    Kvizovi(Icons.Outlined.Quiz),
    Forme(Icons.AutoMirrored.Outlined.Assignment),
    Konsultacije(Icons.Outlined.Schedule),
    Prakticni(Icons.Outlined.Description),
    Ispiti(Icons.Outlined.Schedule),
    Program(Icons.Outlined.Description),
    Tim(Icons.Outlined.Description),
}

@Composable
private fun QuizStartSheet(quiz: QuizSummary, onCancel: () -> Unit, onConfirm: () -> Unit) {
    val strings = LocalStrings.current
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
                    Text(strings.quizQuestionCountLabel, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    Text("${quiz.questionCount}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                }
                if (quiz.durationMinutes != null) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(strings.quizTimeLimitLabel, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Outlined.Timer, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(14.dp))
                            Text(strings.quizMinutesFormat(quiz.durationMinutes), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                        }
                    }
                }
                if (quiz.maxAttempts > 0) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(strings.quizMaxAttemptsLabel, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        Text("${quiz.maxAttempts}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                    }
                }
            }
        }

        Text(
            strings.quizStartWarning,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textMuted,
        )

        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            GlassGhostButton(text = strings.actionCancel, onClick = onCancel, icon = Icons.Outlined.Close, modifier = Modifier.weight(1f))
            GlassButton(text = strings.quizStartAction, onClick = onConfirm, icon = Icons.Outlined.Check, modifier = Modifier.weight(1f))
        }
    }
}
