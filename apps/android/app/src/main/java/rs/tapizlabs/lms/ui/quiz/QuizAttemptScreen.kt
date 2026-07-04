package rs.tapizlabs.lms.ui.quiz

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.animateDpAsState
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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.AttemptQuestion
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource

@Composable
fun QuizAttemptScreen(
    quizId: Int,
    onBack: () -> Unit,
    vm: QuizAttemptViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val headerHazeState = remember { HazeState() }
    val strings = LocalStrings.current
    LaunchedEffect(quizId) { vm.start(quizId) }

    when {
        state.loading -> androidx.compose.material3.Scaffold(
            containerColor = androidx.compose.ui.graphics.Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                    AppTopBar(onBack = onBack, title = strings.quizDefaultTitle, insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
                }
            },
        ) { innerPadding ->
            Box(Modifier.fillMaxSize().hazeSource(headerHazeState)) {
                SkeletonList(count = 4, modifier = Modifier.padding(top = innerPadding.calculateTopPadding() + 12.dp, start = 20.dp, end = 20.dp))
            }
        }
        state.result != null -> QuizResultView(result = state.result!!, title = state.title, onBack = onBack, headerHazeState = headerHazeState)
        else -> QuizQuestions(state = state, vm = vm, onBack = onBack, headerHazeState = headerHazeState)
    }
}

@Composable
private fun QuizQuestions(state: QuizAttemptUiState, vm: QuizAttemptViewModel, onBack: () -> Unit, headerHazeState: HazeState) {
    var showConfirm by remember { mutableStateOf(false) }
    var showLeaveConfirm by remember { mutableStateOf(false) }
    val strings = LocalStrings.current

    // Back-guard: while the attempt is unfinished, intercept back and warn that
    // leaving won't submit. The server draft is already saved, so confirming just
    // navigates away. Disabled once a result is shown (then back is normal).
    BackHandler(enabled = state.result == null) { showLeaveConfirm = true }

    // Soft-blur the questions behind the confirmation sheet, matching the overlay
    // backdrop language used across the app (no-op below API 31).
    val backdropBlur by animateDpAsState(
        targetValue = if (showConfirm) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "quizBackdropBlur",
    )

    Box(Modifier.fillMaxSize()) {
      Box(Modifier.fillMaxSize().blur(backdropBlur)) {
      androidx.compose.material3.Scaffold(
        containerColor = androidx.compose.ui.graphics.Color.Transparent,
        contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
        topBar = {
            FrostedTopBar(headerHazeState) {
                AppTopBar(
                    onBack = onBack,
                    title = state.title.ifBlank { strings.quizDefaultTitle },
                    insetTop = true,
                    modifier = Modifier.padding(horizontal = 20.dp),
                )
            }
        },
      ) { innerPadding ->
        Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            state.remainingSeconds?.let { remaining ->
                item { CountdownBar(remainingSeconds = remaining) }
            }

            item {
                Text(
                    strings.quizAnsweredCountFormat(state.answeredCount, state.questions.size),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }

            itemsIndexed(state.questions, key = { _, q -> q.id }) { index, q ->
                QuestionCard(
                    index = index + 1,
                    question = q,
                    selected = state.answers[q.id].orEmpty(),
                    onToggle = { vm.selectOption(q, it) },
                )
            }
        }

        // Fixed submit button at bottom
        GlassButton(
            text = strings.quizSubmitAction,
            onClick = { showConfirm = true },
            loading = false,
            icon = Icons.Outlined.Check,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 16.dp)
                .navigationBarsPadding(),
        )
        }
      }
      }

        // Confirmation sheet (canonical overlay chrome).
        SheetOverlay(
            visible = showConfirm,
            title = strings.quizSubmitSheetTitle,
            onDismiss = { showConfirm = false },
            heightFraction = null,
            icon = Icons.Outlined.Quiz,
        ) {
            QuizSubmitSheet(
                title = state.title.ifBlank { strings.quizDefaultTitle },
                answeredCount = state.answeredCount,
                totalCount = state.questions.size,
                submitting = state.submitting,
                onCancel = { showConfirm = false },
                onConfirm = { vm.submit(); showConfirm = false },
            )
        }

        // Leave-guard confirmation (canonical destructive overlay, not a native dialog).
        DestructiveConfirmationOverlay(
            visible = showLeaveConfirm,
            title = strings.quizLeaveConfirmTitle,
            message = strings.quizLeaveConfirmMessage,
            confirmText = strings.quizLeaveConfirmAction,
            onConfirm = { showLeaveConfirm = false; onBack() },
            onDismiss = { showLeaveConfirm = false },
        )
    }
}

/**
 * Slim countdown bar (mm:ss). Calm primary tint normally; flips to the coral
 * danger tone under a minute to signal the deadline is near.
 */
@Composable
private fun CountdownBar(remainingSeconds: Long) {
    val strings = LocalStrings.current
    val danger = remainingSeconds < 60
    val tint = if (danger) AppColors.coral else AppColors.primary
    val mm = remainingSeconds / 60
    val ss = remainingSeconds % 60
    val label = "%02d:%02d".format(mm, ss)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(if (danger) AppColors.coral.copy(alpha = 0.12f) else AppColors.accentSoft)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Icon(Icons.Outlined.Timer, contentDescription = null, tint = tint, modifier = Modifier.size(20.dp))
        Text(
            strings.quizTimeRemainingLabel,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            modifier = Modifier.weight(1f),
        )
        Text(
            label,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = tint,
        )
    }
}

@Composable
private fun QuizSubmitSheet(
    title: String,
    answeredCount: Int,
    totalCount: Int,
    submitting: Boolean,
    onCancel: () -> Unit,
    onConfirm: () -> Unit,
) {
    val strings = LocalStrings.current
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // Quiz name (the sheet title "Predaj kviz" is provided by SheetOverlay).
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Quiz, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
            Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary, maxLines = 2, modifier = Modifier.weight(1f))
        }

        // Summary
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(strings.quizAnsweredQuestionsLabel, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                Text(
                    "$answeredCount / $totalCount",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (answeredCount < totalCount) AppColors.coral else AppColors.mint,
                )
            }
        }

        if (answeredCount < totalCount) {
            Text(
                strings.quizIncompleteWarning,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
            )
        }

        // Actions
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            GlassGhostButton(
                text = strings.actionCancel,
                onClick = onCancel,
                icon = Icons.Outlined.Close,
                modifier = Modifier.weight(1f),
            )
            GlassButton(
                text = strings.formSubmitAction,
                onClick = onConfirm,
                loading = submitting,
                loadingText = strings.quizSubmittingLabel,
                icon = Icons.Outlined.Check,
                modifier = Modifier.weight(1f),
            )
        }
    }
}

@Composable
private fun QuestionCard(index: Int, question: AttemptQuestion, selected: List<Int>, onToggle: (Int) -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row {
                Text("$index.", style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.size(8.dp))
                Text(question.text, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
            }
            if (question.type == "multiple") {
                Text(strings.quizMultipleAnswersHint, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
            question.options.sortedBy { it.position }.forEach { opt ->
                val isSel = opt.id in selected
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (isSel) AppColors.accentSoft else AppColors.cardSubtle)
                        .border(1.dp, if (isSel) AppColors.primary else AppColors.stroke, RoundedCornerShape(12.dp))
                        .clickableNoRipple { onToggle(opt.id) }
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        if (isSel) Icons.Outlined.CheckCircle else Icons.Outlined.RadioButtonUnchecked,
                        contentDescription = null,
                        tint = if (isSel) AppColors.primary else AppColors.textMuted,
                        modifier = Modifier.size(20.dp),
                    )
                    Spacer(Modifier.size(10.dp))
                    Text(opt.text, style = MaterialTheme.typography.bodyLarge, color = AppColors.textPrimary, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}

@Composable
private fun QuizResultView(
    result: rs.tapizlabs.lms.data.model.AttemptResult,
    title: String,
    onBack: () -> Unit,
    headerHazeState: HazeState,
) {
    val strings = LocalStrings.current
    androidx.compose.material3.Scaffold(
        containerColor = androidx.compose.ui.graphics.Color.Transparent,
        contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
        topBar = {
            FrostedTopBar(headerHazeState) {
                AppTopBar(
                    onBack = onBack,
                    title = title.ifBlank { strings.quizResultDefaultTitle },
                    insetTop = true,
                    modifier = Modifier.padding(horizontal = 20.dp),
                )
            }
        },
    ) { innerPadding ->
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Box(
                        modifier = Modifier.size(64.dp).clip(CircleShape).background(AppColors.accentSoft),
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Outlined.CheckCircle, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(34.dp)) }
                    Text("${result.percentage.toInt()}%", style = MaterialTheme.typography.headlineLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Text(
                        strings.quizScoreFormat(trim(result.score), trim(result.maxScore)),
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textSecondary,
                    )
                }
            }
        }

        // Detailed per-question breakdown when the quiz exposes it.
        if (result.answers.isNotEmpty()) {
            items(result.answers, key = { it.questionId }) { a ->
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(a.questionText, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            Spacer(Modifier.size(8.dp))
                            StatusChip(if (a.isCorrect) strings.quizAnswerCorrect else strings.quizAnswerIncorrect, if (a.isCorrect) ChipTone.Success else ChipTone.Danger)
                        }
                        Text(strings.quizPointsFormat(trim(a.earnedPoints), a.points), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                        a.explanation?.takeIf { it.isNotBlank() }?.let {
                            Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        }
                    }
                }
            }
        }

        item {
            GlassButton(text = strings.quizFinishAction, onClick = onBack, icon = Icons.Outlined.Check)
        }
    }
    }
}

/** Drops a trailing .0 so "3.0" shows as "3" but "2.5" stays. */
private fun trim(value: Double): String =
    if (value % 1.0 == 0.0) value.toInt().toString() else value.toString()
