package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.TodoCreateRequest
import rs.tapizlms.sdk.generated.models.TodoDelete200Response
import rs.tapizlms.sdk.generated.models.TodoList200ResponseInner
import rs.tapizlms.sdk.generated.models.TodoUpdateRequest

interface TodosApi {
    /**
     * POST todos
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param todoCreateRequest 
     * @return [TodoList200ResponseInner]
     */
    @POST("todos")
    suspend fun todoCreate(@Body todoCreateRequest: TodoCreateRequest): Response<TodoList200ResponseInner>

    /**
     * DELETE todos/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [TodoDelete200Response]
     */
    @DELETE("todos/{id}")
    suspend fun todoDelete(@Path("id") id: kotlin.Int): Response<TodoDelete200Response>

    /**
     * GET todos
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<TodoList200ResponseInner>]
     */
    @GET("todos")
    suspend fun todoList(): Response<kotlin.collections.List<TodoList200ResponseInner>>

    /**
     * PATCH todos/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @param todoUpdateRequest 
     * @return [TodoList200ResponseInner]
     */
    @PATCH("todos/{id}")
    suspend fun todoUpdate(@Path("id") id: kotlin.Int, @Body todoUpdateRequest: TodoUpdateRequest): Response<TodoList200ResponseInner>

}
