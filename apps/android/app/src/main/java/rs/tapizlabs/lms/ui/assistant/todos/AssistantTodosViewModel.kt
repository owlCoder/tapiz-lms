package rs.tapizlabs.lms.ui.assistant.todos

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.Todo
import rs.tapizlabs.lms.data.repository.TodoRepository
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AssistantTodosUiState(
    val loading: Boolean = true,
    val refreshing: Boolean = false,
    val todos: List<Todo> = emptyList(),
    val error: String? = null,
    val busy: Boolean = false,
    val createOpen: Boolean = false,
    /** The todo being edited in the sheet, or null when the sheet is for creating. */
    val editingTodo: Todo? = null,
    /** One-shot success message surfaced as a toast, then cleared. */
    val message: String? = null,
) {
    /** The create/edit sheet is open either for a new todo or to edit an existing one. */
    val sheetOpen: Boolean get() = createOpen || editingTodo != null
}

@HiltViewModel
class AssistantTodosViewModel @Inject constructor(
    private val repo: TodoRepository,
) : ViewModel() {

    private val _state = MutableStateFlow(AssistantTodosUiState())
    val state: StateFlow<AssistantTodosUiState> = _state.asStateFlow()

    init { load() }

    fun load() {
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    fun refresh() {
        _state.update { it.copy(refreshing = true, error = null) }
        viewModelScope.launch { fetch() }
    }

    private suspend fun fetch() {
        when (val r = repo.list()) {
            is Outcome.Success -> _state.update { it.copy(loading = false, refreshing = false, todos = r.data) }
            is Outcome.Failure -> _state.update { it.copy(loading = false, refreshing = false, error = r.message) }
        }
    }

    fun openCreate() = _state.update { it.copy(createOpen = true, editingTodo = null) }
    fun closeCreate() = _state.update { it.copy(createOpen = false) }

    fun openEdit(todo: Todo) = _state.update { it.copy(editingTodo = todo, createOpen = false) }
    fun closeEdit() = _state.update { it.copy(editingTodo = null) }

    fun consumeMessage() = _state.update { it.copy(message = null) }

    fun create(content: String) {
        if (content.isBlank()) return
        _state.update { it.copy(busy = true) }
        viewModelScope.launch {
            when (val r = repo.create(content.trim())) {
                is Outcome.Success -> _state.update {
                    it.copy(busy = false, createOpen = false, todos = it.todos + r.data, message = CurrentStrings.value.assistantTodoAddedToast)
                }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
            }
        }
    }

    fun toggleDone(todo: Todo) {
        _state.update { s -> s.copy(todos = s.todos.map { if (it.id == todo.id) it.copy(isDone = !it.isDone) else it }) }
        viewModelScope.launch {
            when (val r = repo.update(todo.id, isDone = !todo.isDone)) {
                is Outcome.Success -> _state.update { s -> s.copy(todos = s.todos.map { if (it.id == todo.id) r.data else it }) }
                is Outcome.Failure -> _state.update { s ->
                    s.copy(error = r.message, todos = s.todos.map { if (it.id == todo.id) todo else it })
                }
            }
        }
    }

    fun editContent(id: Int, content: String) {
        if (content.isBlank()) return
        _state.update { it.copy(busy = true) }
        viewModelScope.launch {
            when (val r = repo.update(id, content = content.trim())) {
                is Outcome.Success -> _state.update { s ->
                    s.copy(busy = false, editingTodo = null, todos = s.todos.map { if (it.id == id) r.data else it }, message = CurrentStrings.value.assistantTodoEditedToast)
                }
                is Outcome.Failure -> _state.update { it.copy(busy = false, error = r.message) }
            }
        }
    }

    fun delete(id: Int) {
        _state.update { s -> s.copy(todos = s.todos.filterNot { it.id == id }) }
        viewModelScope.launch {
            if (repo.delete(id) is Outcome.Failure) load()
            else _state.update { it.copy(message = CurrentStrings.value.assistantTodoDeletedToast) }
        }
    }
}
