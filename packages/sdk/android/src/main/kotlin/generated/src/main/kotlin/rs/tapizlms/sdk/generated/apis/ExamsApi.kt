package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.ExamMyTerms200ResponseInner
import rs.tapizlms.sdk.generated.models.ExamRegisterRequest
import rs.tapizlms.sdk.generated.models.NewsDelete200Response

interface ExamsApi {
    /**
     * GET exams/my
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<ExamMyTerms200ResponseInner>]
     */
    @GET("exams/my")
    suspend fun examMyTerms(): Response<kotlin.collections.List<ExamMyTerms200ResponseInner>>

    /**
     * POST exams/terms/{id}/register
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *
     * @param id 
     * @param examRegisterRequest 
     * @return [NewsDelete200Response]
     */
    @POST("exams/terms/{id}/register")
    suspend fun examRegister(@Path("id") id: kotlin.Int, @Body examRegisterRequest: ExamRegisterRequest): Response<NewsDelete200Response>

    /**
     * DELETE exams/terms/{id}/register
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 409: Error
     *  - 500: Error
     *
     * @param id 
     * @return [NewsDelete200Response]
     */
    @DELETE("exams/terms/{id}/register")
    suspend fun examUnregister(@Path("id") id: kotlin.Int): Response<NewsDelete200Response>

}
