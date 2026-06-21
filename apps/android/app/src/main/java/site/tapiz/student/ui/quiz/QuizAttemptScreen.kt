package site.tapiz.student.ui.quiz

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.AttemptQuestion
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.LoadingState
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion

@Composable
fun QuizAttemptScreen(
    quizId: Int,
    onBack: () -> Unit,
    vm: QuizAttemptViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(quizId) { vm.start(quizId) }

    when {
        state.loading -> Box(Modifier.fillMaxSize().padding(top = 52.dp)) {
            AppTopBar(onBack = onBack, title = "Kviz", modifier = Modifier.padding(horizontal = 20.dp))
            LoadingState()
        }
        state.result != null -> QuizResultView(result = state.result!!, title = state.title, onBack = onBack)
        else -> QuizQuestions(state = state, vm = vm, onBack = onBack)
    }
}

@Composable
private fun QuizQuestions(state: QuizAttemptUiState, vm: QuizAttemptViewModel, onBack: () -> Unit) {
    var showConfirm by remember { mutableStateOf(false) }

    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 52.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item { AppTopBar(onBack = onBack, title = state.title.ifBlank { "Kviz" }) }

            state.error?.let { item { ErrorBanner(it) } }

            item {
                Text(
                    "Odgovoreno ${state.answeredCount}/${state.questions.size}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }

            itemsIndexed(state.questions) { index, q ->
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
            text = "Predaj kviz",
            onClick = { showConfirm = true },
            loading = false,
            icon = Icons.Outlined.Check,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 16.dp)
                .navigationBarsPadding(),
        )

        // Dim scrim
        AnimatedVisibility(
            visible = showConfirm,
            enter = fadeIn(Motion.enterTween(200)),
            exit = fadeOut(Motion.exitTween(180)),
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.45f))
                    .clickableNoRipple { showConfirm = false },
            )
        }

        // Confirmation bottom sheet
        AnimatedVisibility(
            visible = showConfirm,
            modifier = Modifier.align(Alignment.BottomCenter),
            enter = slideInVertically(Motion.enterTween(280)) { it } + fadeIn(Motion.enterTween(280)),
            exit = slideOutVertically(Motion.exitTween(220)) { it } + fadeOut(Motion.exitTween(180)),
        ) {
            QuizSubmitSheet(
                title = state.title.ifBlank { "Kviz" },
                answeredCount = state.answeredCount,
                totalCount = state.questions.size,
                submitting = state.submitting,
                onCancel = { showConfirm = false },
                onConfirm = { vm.submit(); showConfirm = false },
            )
        }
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
        // Header
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Quiz, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp)) }
            Column(Modifier.weight(1f)) {
                Text("Predaj kviz", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
                Text(title, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, maxLines = 1)
            }
        }

        // Summary
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Odgovoreno pitanja", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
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
                "Nisi odgovorio/la na sva pitanja. Možeš i dalje predati kviz.",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
            )
        }

        // Actions
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            GlassButton(
                text = "Odustani",
                onClick = onCancel,
                icon = Icons.Outlined.Close,
                modifier = Modifier.weight(1f),
            )
            GlassButton(
                text = "Predaj",
                onClick = onConfirm,
                loading = submitting,
                loadingText = "Predaja…",
                icon = Icons.Outlined.Check,
                modifier = Modifier.weight(1f),
            )
        }
    }
}

@Composable
private fun QuestionCard(index: Int, question: AttemptQuestion, selected: List<Int>, onToggle: (Int) -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row {
                Text("$index.", style = MaterialTheme.typography.titleMedium, color = AppColors.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.size(8.dp))
                Text(question.text, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
            }
            if (question.type == "multiple") {
                Text("Moguće više tačnih odgovora", style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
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
private fun QuizResultView(result: site.tapiz.student.data.model.AttemptResult, title: String, onBack: () -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = title.ifBlank { "Rezultat" }) }

        item {
            GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Box(
                        modifier = Modifier.size(64.dp).clip(CircleShape).background(AppColors.accentSoft),
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Outlined.CheckCircle, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(34.dp)) }
                    Text("${result.percentage.toInt()}%", style = MaterialTheme.typography.headlineLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Text(
                        "Osvojeno ${trim(result.score)} / ${trim(result.maxScore)} poena",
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
                            StatusChip(if (a.isCorrect) "Tačno" else "Netačno", if (a.isCorrect) ChipTone.Success else ChipTone.Danger)
                        }
                        Text("${trim(a.earnedPoints)} / ${a.points} poena", style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                        a.explanation?.takeIf { it.isNotBlank() }?.let {
                            Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        }
                    }
                }
            }
        }

        item {
            GlassButton(text = "Završi", onClick = onBack, icon = Icons.Outlined.Check)
        }
    }
}

/** Drops a trailing .0 so "3.0" shows as "3" but "2.5" stays. */
private fun trim(value: Double): String =
    if (value % 1.0 == 0.0) value.toInt().toString() else value.toString()
