package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/** An assistant's to-do item — `GET/POST/PATCH/DELETE /todos`. */
@Serializable
data class Todo(
    val id: Int,
    val content: String = "",
    val isDone: Boolean = false,
    val position: Int = 0,
)
