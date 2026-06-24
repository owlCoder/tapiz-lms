package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NewsListPublic200ResponseInner

interface NewsApi {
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

}
