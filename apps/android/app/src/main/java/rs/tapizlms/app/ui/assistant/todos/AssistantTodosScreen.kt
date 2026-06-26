package rs.tapizlms.app.ui.assistant.todos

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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.data.model.Todo
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.CircleIconButton
import rs.tapizlms.app.ui.components.DismissibleNoticeBanner
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassTextField
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SegmentTab
import rs.tapizlms.app.ui.components.SegmentedTabs
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantTodosScreen(
    onBack: () -> Unit,
    vm: AssistantTodosViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    var helpDismissed by rememberSaveable { mutableStateOf(false) }
    var tab by rememberSaveable { mutableStateOf(0) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    val active = state.todos.filterNot { it.isDone }
    val done = state.todos.filter { it.isDone }
    val shown = if (tab == 0) active else done

    Box(Modifier.fillMaxSize()) {
        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 132.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                state.error?.let { item { ErrorBanner(it) } }

                if (!state.loading) {
                    item("tabs") {
                        SegmentedTabs(
                            tabs = listOf(
                                SegmentTab("U toku", Icons.Outlined.RadioButtonUnchecked, count = active.size),
                                SegmentTab("Završeno", Icons.Outlined.CheckCircle, count = done.size),
                            ),
                            selectedIndex = tab,
                            onSelect = { tab = it },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }

                if (!helpDismissed) {
                    item("help") {
                        DismissibleNoticeBanner(
                            message = "Tvoja lična lista obaveza. Dodirni kvadratić da označiš zadatak završenim, ili tekst da ga izmeniš.",
                            onDismiss = { helpDismissed = true },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }

                when {
                    state.loading -> item { SkeletonList(count = 4) }
                    shown.isEmpty() -> item("empty") {
                        if (tab == 0) {
                            EmptyState("Nema zadataka u toku", "Dodaj zadatak dugmetom u zaglavlju.", icon = Icons.Outlined.CheckCircle)
                        } else {
                            EmptyState("Nema završenih", "Završeni zadaci se pojavljuju ovde.", icon = Icons.Outlined.CheckCircle)
                        }
                    }
                    else -> items(shown, key = { it.id }) { todo ->
                        TodoRow(
                            todo = todo,
                            onToggle = { vm.toggleDone(todo) },
                            onEdit = { content -> vm.editContent(todo.id, content) },
                            onDelete = { vm.delete(todo.id) },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter), hazeState = headerHazeState)
        Row(
            modifier = Modifier.align(Alignment.TopCenter).fillMaxWidth().zIndex(2f).statusBarsPadding().padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AppTopBar(onBack = onBack, title = "Zadaci", subtitle = "Tvoja lična lista", modifier = Modifier.weight(1f))
            CircleIconButton(Icons.Outlined.Add, onClick = vm::openCreate, contentDescription = "Novi zadatak")
        }
    }

    CreateTodoSheet(
        visible = state.createOpen,
        busy = state.busy,
        onDismiss = vm::closeCreate,
        onSave = vm::create,
    )
}

@Composable
private fun TodoRow(
    todo: Todo,
    onToggle: () -> Unit,
    onEdit: (String) -> Unit,
    onDelete: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var editing by remember(todo.id) { mutableStateOf(false) }
    var draft by remember(todo.id) { mutableStateOf(todo.content) }

    GlassCard(modifier = modifier.fillMaxWidth(), contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp)) {
        if (editing) {
            Column {
                GlassTextField(value = draft, onValueChange = { draft = it }, label = "Sadržaj zadatka")
                Row(modifier = Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    IconButton(onClick = { editing = false; draft = todo.content }) {
                        Icon(Icons.Outlined.Close, contentDescription = "Otkaži", tint = AppColors.textMuted)
                    }
                    IconButton(onClick = { editing = false; onEdit(draft) }) {
                        Icon(Icons.Outlined.Save, contentDescription = "Sačuvaj", tint = AppColors.primary)
                    }
                }
            }
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(26.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (todo.isDone) AppColors.primary else AppColors.cardSubtle)
                        .clickableNoRipple(onToggle),
                    contentAlignment = Alignment.Center,
                ) {
                    if (todo.isDone) {
                        Icon(Icons.Outlined.Check, contentDescription = "Završeno", tint = AppColors.onPrimary, modifier = Modifier.size(16.dp))
                    }
                }
                Text(
                    todo.content,
                    style = MaterialTheme.typography.bodyLarge,
                    color = if (todo.isDone) AppColors.textMuted else AppColors.textPrimary,
                    textDecoration = if (todo.isDone) TextDecoration.LineThrough else TextDecoration.None,
                    fontWeight = FontWeight.Medium,
                    maxLines = 3,
                    modifier = Modifier.weight(1f).padding(start = 12.dp).clickableNoRipple { editing = true },
                )
                CircleIconButton(Icons.Outlined.Delete, onDelete, contentDescription = "Obriši")
            }
        }
    }
}

@Composable
private fun CreateTodoSheet(
    visible: Boolean,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSave: (String) -> Unit,
) {
    SheetOverlay(visible = visible, title = "Novi zadatak", onDismiss = onDismiss, heightFraction = null) {
        var content by remember(visible) { mutableStateOf("") }
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassTextField(value = content, onValueChange = { content = it }, label = "Sadržaj zadatka")
            GlassButton(
                text = "Sačuvaj",
                icon = Icons.Outlined.Save,
                enabled = content.isNotBlank() && !busy,
                loading = busy,
                loadingText = "Čuvanje…",
                onClick = { onSave(content) },
            )
        }
    }
}
