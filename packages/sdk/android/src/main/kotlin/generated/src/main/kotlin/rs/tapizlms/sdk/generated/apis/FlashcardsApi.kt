package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.FlashcardCreateRequest
import rs.tapizlms.sdk.generated.models.FlashcardList200ResponseInner
import rs.tapizlms.sdk.generated.models.FlashcardSetCreateRequest
import rs.tapizlms.sdk.generated.models.FlashcardSetList200ResponseInner
import rs.tapizlms.sdk.generated.models.FlashcardSetUpdateRequest
import rs.tapizlms.sdk.generated.models.FlashcardShareLinkCreate201Response
import rs.tapizlms.sdk.generated.models.FlashcardShareLinkCreateRequest
import rs.tapizlms.sdk.generated.models.FlashcardShareLinkGet200Response
import rs.tapizlms.sdk.generated.models.FlashcardUpdateRequest
import rs.tapizlms.sdk.generated.models.NewsDelete200Response
import rs.tapizlms.sdk.generated.models.StudentPublishedFlashcardCards200ResponseInner
import rs.tapizlms.sdk.generated.models.StudentPublishedFlashcardSetList200ResponseInner

interface FlashcardsApi {
    /**
     * POST flashcards/sets/{id}/cards
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @param flashcardCreateRequest 
     * @return [FlashcardList200ResponseInner]
     */
    @POST("flashcards/sets/{id}/cards")
    suspend fun flashcardCreate(@Path("id") id: kotlin.Int, @Body flashcardCreateRequest: FlashcardCreateRequest): Response<FlashcardList200ResponseInner>

    /**
     * DELETE flashcards/sets/{id}/cards/{cardId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 500: Error
     *
     * @param id 
     * @param cardId 
     * @return [NewsDelete200Response]
     */
    @DELETE("flashcards/sets/{id}/cards/{cardId}")
    suspend fun flashcardDelete(@Path("id") id: kotlin.Int, @Path("cardId") cardId: kotlin.Int): Response<NewsDelete200Response>

    /**
     * GET flashcards/sets/{id}/cards
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [kotlin.collections.List<FlashcardList200ResponseInner>]
     */
    @GET("flashcards/sets/{id}/cards")
    suspend fun flashcardList(@Path("id") id: kotlin.Int): Response<kotlin.collections.List<FlashcardList200ResponseInner>>

    /**
     * POST flashcards/sets
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param flashcardSetCreateRequest 
     * @return [FlashcardSetList200ResponseInner]
     */
    @POST("flashcards/sets")
    suspend fun flashcardSetCreate(@Body flashcardSetCreateRequest: FlashcardSetCreateRequest): Response<FlashcardSetList200ResponseInner>

    /**
     * DELETE flashcards/sets/{id}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [NewsDelete200Response]
     */
    @DELETE("flashcards/sets/{id}")
    suspend fun flashcardSetDelete(@Path("id") id: kotlin.Int): Response<NewsDelete200Response>

    /**
     * GET flashcards/sets
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<FlashcardSetList200ResponseInner>]
     */
    @GET("flashcards/sets")
    suspend fun flashcardSetList(): Response<kotlin.collections.List<FlashcardSetList200ResponseInner>>

    /**
     * PATCH flashcards/sets/{id}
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
     * @param flashcardSetUpdateRequest 
     * @return [FlashcardSetList200ResponseInner]
     */
    @PATCH("flashcards/sets/{id}")
    suspend fun flashcardSetUpdate(@Path("id") id: kotlin.Int, @Body flashcardSetUpdateRequest: FlashcardSetUpdateRequest): Response<FlashcardSetList200ResponseInner>

    /**
     * POST flashcards/sets/{id}/share
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @param flashcardShareLinkCreateRequest 
     * @return [FlashcardShareLinkCreate201Response]
     */
    @POST("flashcards/sets/{id}/share")
    suspend fun flashcardShareLinkCreate(@Path("id") id: kotlin.Int, @Body flashcardShareLinkCreateRequest: FlashcardShareLinkCreateRequest): Response<FlashcardShareLinkCreate201Response>

    /**
     * GET flashcards/sets/{id}/share
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [FlashcardShareLinkGet200Response]
     */
    @GET("flashcards/sets/{id}/share")
    suspend fun flashcardShareLinkGet(@Path("id") id: kotlin.Int): Response<FlashcardShareLinkGet200Response>

    /**
     * DELETE flashcards/sets/{id}/share
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [NewsDelete200Response]
     */
    @DELETE("flashcards/sets/{id}/share")
    suspend fun flashcardShareLinkRevoke(@Path("id") id: kotlin.Int): Response<NewsDelete200Response>

    /**
     * PATCH flashcards/sets/{id}/cards/{cardId}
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
     * @param cardId 
     * @param flashcardUpdateRequest 
     * @return [FlashcardList200ResponseInner]
     */
    @PATCH("flashcards/sets/{id}/cards/{cardId}")
    suspend fun flashcardUpdate(@Path("id") id: kotlin.Int, @Path("cardId") cardId: kotlin.Int, @Body flashcardUpdateRequest: FlashcardUpdateRequest): Response<FlashcardList200ResponseInner>

    /**
     * GET published-flashcards/study/{id}/cards
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param id 
     * @return [kotlin.collections.List<StudentPublishedFlashcardCards200ResponseInner>]
     */
    @GET("published-flashcards/study/{id}/cards")
    suspend fun studentPublishedFlashcardCards(@Path("id") id: kotlin.Int): Response<kotlin.collections.List<StudentPublishedFlashcardCards200ResponseInner>>

    /**
     * GET published-flashcards/subject/{subjectId}
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param subjectId 
     * @return [kotlin.collections.List<StudentPublishedFlashcardSetList200ResponseInner>]
     */
    @GET("published-flashcards/subject/{subjectId}")
    suspend fun studentPublishedFlashcardSetList(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<StudentPublishedFlashcardSetList200ResponseInner>>

}
