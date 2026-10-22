package rs.tapizlabs.lms.ui.learning

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.testTag
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.StudyCard
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
internal fun FlashcardOverlay(state: LearningState, vm: LearningViewModel) {
    val s = LocalStrings.current
    val copy = s.learning
    var index by rememberSaveable(state.openSet?.id, state.openPublished) { mutableIntStateOf(0) }
    var answerVisible by rememberSaveable(state.openSet?.id, state.openPublished, index) { mutableStateOf(false) }
    var editing by rememberSaveable { mutableStateOf(false) }
    var editingId by rememberSaveable { mutableStateOf<Int?>(null) }
    var question by rememberSaveable { mutableStateOf("") }
    var answer by rememberSaveable { mutableStateOf("") }
    var renaming by rememberSaveable { mutableStateOf(false) }
    var name by rememberSaveable { mutableStateOf("") }
    var deletingSet by remember { mutableStateOf(false) }
    var deletingCard by remember { mutableStateOf<StudyCard?>(null) }
    var seenMutation by rememberSaveable { mutableIntStateOf(state.mutationDone) }
    LaunchedEffect(state.mutationDone) {
        if (state.mutationDone > seenMutation) { editing = false; renaming = false; deletingSet = false; deletingCard = null }
        seenMutation = state.mutationDone
    }
    LaunchedEffect(state.cards.size, state.mutationDone) { index = index.coerceIn(0, (state.cards.size - 1).coerceAtLeast(0)); answerVisible = false }
    val card = state.cards.getOrNull(index.coerceAtMost((state.cards.size - 1).coerceAtLeast(0)))
    SheetOverlay(state.openSet != null, state.openSet?.name.orEmpty(), onDismiss = { if (!state.busy) vm.closeSet() }, icon = Icons.Outlined.Style) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            state.error?.let { ErrorBanner(it) }
            if (state.cardsLoading) SkeletonList(1)
            else if (card == null) EmptyState(copy.noCards, copy.cardsHint, Icons.Outlined.Style)
            else {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("${index.coerceAtMost(state.cards.lastIndex) + 1} / ${state.cards.size}", style = MaterialTheme.typography.labelLarge, color = AppColors.textSecondary)
                    LinearProgressIndicator(progress = { (index + 1f) / state.cards.size }, modifier = Modifier.weight(1f), color = AppColors.textPrimary, trackColor = AppColors.cardSubtle)
                }
                GlassCard(Modifier.fillMaxWidth().testTag("study-card")) {
                    Column(Modifier.heightIn(min = 130.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text(if (answerVisible) copy.answer else copy.question, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
                        Text(if (answerVisible) card.answer else card.question, style = MaterialTheme.typography.bodyLarge, color = AppColors.textPrimary)
                    }
                }
                GlassButton(if (answerVisible) copy.showQuestion else copy.showAnswer, { answerVisible = !answerVisible }, icon = Icons.Outlined.Flip)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    GlassGhostButton(copy.previous, { index = (index - 1).coerceAtLeast(0); answerVisible = false }, enabled = index > 0, icon = Icons.AutoMirrored.Outlined.ArrowBack, modifier = Modifier.weight(1f))
                    GlassGhostButton(s.actionNext, { index = (index + 1).coerceAtMost(state.cards.lastIndex); answerVisible = false }, enabled = index < state.cards.lastIndex, icon = Icons.AutoMirrored.Outlined.ArrowForward, modifier = Modifier.weight(1f))
                }
            }
            if (!state.openPublished) {
                HorizontalDivider(color = AppColors.stroke)
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    val addCard = { editingId = null; question = ""; answer = ""; editing = true }
                    if (card == null) GlassButton(copy.addCard, addCard, modifier = Modifier.weight(1f), enabled = !state.busy, icon = Icons.Outlined.Add)
                    else GlassGhostButton(copy.addCard, addCard, modifier = Modifier.weight(1f), enabled = !state.busy, icon = Icons.Outlined.Add)
                    if (!state.busy) RowActionsMenu(listOf(
                        RowAction(copy.share, Icons.Outlined.Link, vm::showSharing),
                        RowAction(copy.editSet, Icons.Outlined.DriveFileRenameOutline, { name = state.openSet?.name.orEmpty(); renaming = true }),
                        RowAction(copy.deleteSet, Icons.Outlined.DeleteForever, { deletingSet = true }, AppColors.coral),
                    ), contentDescription = copy.setActions)
                }
                if (card != null) Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    GlassGhostButton(copy.editCard, { editingId = card.id; question = card.question; answer = card.answer; editing = true }, modifier = Modifier.weight(1f), enabled = !state.busy, icon = Icons.Outlined.Edit)
                    GlassDangerButton(copy.deleteCard, { deletingCard = card }, modifier = Modifier.weight(1f), enabled = !state.busy, icon = Icons.Outlined.Delete)
                }
            }
        }
    }
    SheetOverlay(editing, if (editingId == null) copy.addCard else copy.editCard, onDismiss = { if (!state.busy) editing = false }) {
        Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            GlassTextField(question, { question = it }, label = copy.question, singleLine = false)
            GlassTextField(answer, { answer = it }, label = copy.answer, singleLine = false)
            state.error?.let { ErrorBanner(it) }
            GlassButton(s.actionSave, { vm.saveCard(editingId, question, answer) },
                enabled = question.isNotBlank() && answer.isNotBlank() && question.length <= 2000 && answer.length <= 2000 && !state.busy, loading = state.busy)
        }
    }
    SheetOverlay(renaming, copy.editSet, onDismiss = { if (!state.busy) renaming = false }) {
        Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            GlassTextField(name, { name = it }, label = copy.setName)
            state.error?.let { ErrorBanner(it) }
            GlassButton(s.actionSave, { vm.renameSet(name) }, enabled = name.isNotBlank() && name.length <= 200 && !state.busy, loading = state.busy)
        }
    }
    ShareFlashcardsOverlay(state, vm)
    DestructiveConfirmationOverlay(deletingSet, copy.deleteSet, state.openSet?.name.orEmpty(), copy.deleteSet,
        onConfirm = { state.openSet?.let(vm::deleteSet) }, onDismiss = { if (!state.busy) deletingSet = false })
    DestructiveConfirmationOverlay(deletingCard != null, copy.deleteCard, deletingCard?.question.orEmpty(), copy.deleteCard,
        onConfirm = { deletingCard?.let(vm::deleteCard) }, onDismiss = { if (!state.busy) deletingCard = null })
}
