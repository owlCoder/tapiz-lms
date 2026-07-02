package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NewsCreateRequest
import rs.tapizlms.sdk.generated.models.NewsDelete200Response
import rs.tapizlms.sdk.generated.models.NewsListPublic200ResponseInner
import rs.tapizlms.sdk.generated.models.NewsUpdateRequest

interface NewsApi {
    /**
     * POST news
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param newsCreateRequest 
     * @return [NewsListPublic200ResponseInner]
     */
    @POST("news")
    suspend fun newsCreate(@Body newsCreateRequest: NewsCreateRequest): Response<NewsListPublic200ResponseInner>

    /**
     * DELETE news/{id}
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
     * @return [NewsDelete200Response]
     */
    @DELETE("news/{id}")
    suspend fun newsDelete(@Path("id") id: kotlin.Int): Response<NewsDelete200Response>

    /**
     * GET news
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<NewsListPublic200ResponseInner>]
     */
    @GET("news")
    suspend fun newsListAll(): Response<kotlin.collections.List<NewsListPublic200ResponseInner>>

    /**
     * GET news/public
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 500: Error
     *
     * @return [kotlin.collections.List<NewsListPublic200ResponseInner>]
     */
    @GET("news/public")
    suspend fun newsListPublic(): Response<kotlin.collections.List<NewsListPublic200ResponseInner>>

    /**
     * PATCH news/{id}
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
     * @param newsUpdateRequest 
     * @return [NewsListPublic200ResponseInner]
     */
    @PATCH("news/{id}")
    suspend fun newsUpdate(@Path("id") id: kotlin.Int, @Body newsUpdateRequest: NewsUpdateRequest): Response<NewsListPublic200ResponseInner>

}
