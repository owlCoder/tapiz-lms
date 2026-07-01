package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.Todo
import rs.tapizlms.sdk.generated.apis.TodosApi
import rs.tapizlms.sdk.generated.models.TodoCreateRequest
import rs.tapizlms.sdk.generated.models.TodoList200ResponseInner
import rs.tapizlms.sdk.generated.models.TodoUpdateRequest
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Uses the generated `TodosApi` (RouteContract Phase 4, assistant-only, now also
 * Android-targeted — see `apps/api/MIGRATIONPLAN.md`). No offline cache: todos are
 * assistant-authored working data, not read-heavy reference data.
 */
@Singleton
class TodoRepository @Inject constructor(
    private val api: TodosApi,
) {
    suspend fun list(): Outcome<List<Todo>> = apiCall {
        val response = api.todoList()
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body()) { "todoList: successful response with null body" }.map(::toTodo)
    }

    suspend fun create(content: String): Outcome<Todo> = apiCall {
        val response = api.todoCreate(TodoCreateRequest(content))
        if (!response.isSuccessful) throw HttpException(response)
        toTodo(requireNotNull(response.body()) { "todoCreate: successful response with null body" })
    }

    suspend fun update(id: Int, content: String? = null, isDone: Boolean? = null, position: Int? = null): Outcome<Todo> =
        apiCall {
            val response = api.todoUpdate(id, TodoUpdateRequest(content = content, isDone = isDone, position = position))
            if (!response.isSuccessful) throw HttpException(response)
            toTodo(requireNotNull(response.body()) { "todoUpdate: successful response with null body" })
        }

    suspend fun delete(id: Int): Outcome<Unit> = apiCall {
        val response = api.todoDelete(id)
        if (!response.isSuccessful) throw HttpException(response)
    }
}

private fun toTodo(row: TodoList200ResponseInner): Todo = Todo(
    id = row.id,
    content = row.content,
    isDone = row.isDone,
    position = row.position,
)
