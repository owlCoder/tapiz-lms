package rs.tapizlabs.lms.ui.assistant.todos

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.automirrored.outlined.Notes
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.Save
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
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlabs.lms.data.model.Todo
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.CircleIconButton
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

@Composable
fun AssistantTodosScreen(
    onBack: () -> Unit,
    vm: AssistantTodosViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val strings = LocalStrings.current
    var tab by rememberSaveable { mutableStateOf(0) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    val active = state.todos.filterNot { it.isDone }
    val done = state.todos.filter { it.isDone }
    val shown = if (tab == 0) active else done

    // Frost the screen behind the create/edit sheet — same overlay language as search.
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (state.sheetOpen) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "todosBackdropBlur",
    )

    Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                Row(
                    modifier = Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 20.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    AppTopBar(onBack = onBack, title = strings.assistantTodosTitle, subtitle = strings.assistantTodosSubtitle, modifier = Modifier.weight(1f))
                    CircleIconButton(Icons.Outlined.Add, onClick = vm::openCreate, contentDescription = strings.assistantNewTodoDescription)
                }
                }
            },
        ) { innerPadding ->
        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                state.error?.let { item { ErrorBanner(it) } }

                if (!state.loading) {
                    item("tabs") {
                        SegmentedTabs(
                            tabs = listOf(
                                SegmentTab(strings.assistantTabInProgress, Icons.Outlined.RadioButtonUnchecked, count = active.size),
                                SegmentTab(strings.assistantTabDone, Icons.Outlined.CheckCircle, count = done.size),
                            ),
                            selectedIndex = tab,
                            onSelect = { tab = it },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }

                when {
                    state.loading -> item { SkeletonList(count = 4) }
                    shown.isEmpty() -> item("empty") {
                        if (tab == 0) {
                            EmptyState(strings.assistantNoActiveTodosTitle, strings.assistantNoActiveTodosSubtitle, icon = Icons.Outlined.CheckCircle)
                        } else {
                            EmptyState(strings.assistantNoDoneTodosTitle, strings.assistantNoDoneTodosSubtitle, icon = Icons.Outlined.CheckCircle)
                        }
                    }
                    else -> items(shown, key = { it.id }) { todo ->
                        TodoRow(
                            todo = todo,
                            onToggle = { vm.toggleDone(todo) },
                            onEdit = { vm.openEdit(todo) },
                            onDelete = { vm.delete(todo.id) },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }
            }
        }
        }
    }

    TodoSheet(
        visible = state.sheetOpen,
        editing = state.editingTodo,
        busy = state.busy,
        onDismiss = { if (state.editingTodo != null) vm.closeEdit() else vm.closeCreate() },
        onCreate = vm::create,
        onSave = { content -> state.editingTodo?.let { vm.editContent(it.id, content) } },
    )
}

@Composable
private fun TodoRow(
    todo: Todo,
    onToggle: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    GlassCard(modifier = modifier.fillMaxWidth(), contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(26.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(if (todo.isDone) AppColors.primary else AppColors.cardSubtle)
                    .then(
                        if (!todo.isDone) Modifier.border(1.dp, AppColors.stroke, RoundedCornerShape(8.dp)) else Modifier,
                    )
                    .clickableNoRipple(onToggle),
                contentAlignment = Alignment.Center,
            ) {
                if (todo.isDone) {
                    Icon(Icons.Outlined.Check, contentDescription = strings.assistantTodoDoneDescription, tint = AppColors.onPrimary, modifier = Modifier.size(16.dp))
                }
            }
            Text(
                todo.content,
                style = MaterialTheme.typography.bodyLarge,
                color = if (todo.isDone) AppColors.textMuted else AppColors.textPrimary,
                textDecoration = if (todo.isDone) TextDecoration.LineThrough else TextDecoration.None,
                fontWeight = FontWeight.Medium,
                maxLines = 3,
                modifier = Modifier.weight(1f).padding(start = 12.dp),
            )
            CircleIconButton(Icons.Outlined.EditNote, onEdit, contentDescription = strings.assistantEditTodoDescription)
            CircleIconButton(Icons.Outlined.DeleteOutline, onDelete, tint = AppColors.coral, contentDescription = strings.assistantDeleteTodoDescription)
        }
    }
}

@Composable
private fun TodoSheet(
    visible: Boolean,
    editing: Todo?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onCreate: (String) -> Unit,
    onSave: (String) -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = if (editing != null) strings.assistantEditTodoTitle else strings.assistantNewTodoTitle,
        onDismiss = onDismiss,
        heightFraction = null,
        icon = Icons.Outlined.CheckCircle,
    ) {
        var content by remember(editing?.id, visible) { mutableStateOf(editing?.content.orEmpty()) }
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassTextField(value = content, onValueChange = { content = it }, label = strings.assistantTodoContentLabel, leadingIcon = Icons.AutoMirrored.Outlined.Notes)
            GlassButton(
                text = strings.actionSave,
                icon = Icons.Outlined.Save,
                enabled = content.isNotBlank() && !busy,
                loading = busy,
                loadingText = strings.savingLabel,
                onClick = { if (editing != null) onSave(content) else onCreate(content) },
            )
        }
    }
}
