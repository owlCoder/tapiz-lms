package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.SessionList200ResponseInner
import rs.tapizlms.sdk.generated.models.SessionRotate200Response
import rs.tapizlms.sdk.generated.models.SessionStudent200ResponseInner

interface SessionApi {
    /**
     * GET sessions/active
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
     * @param subjectId 
     * @return [kotlin.collections.List<SessionRotate200Response>]
     */
    @GET("sessions/active")
    suspend fun sessionActive(@Query("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<SessionRotate200Response>>

    /**
     * GET sessions/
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
     * @param subjectId 
     * @return [kotlin.collections.List<SessionList200ResponseInner>]
     */
    @GET("sessions/")
    suspend fun sessionList(@Query("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<SessionList200ResponseInner>>

    /**
     * POST sessions/rotate/{id}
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
     * @return [SessionRotate200Response]
     */
    @POST("sessions/rotate/{id}")
    suspend fun sessionRotate(@Path("id") id: kotlin.Int): Response<SessionRotate200Response>

    /**
     * GET sessions/student
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param subjectId 
     * @return [kotlin.collections.List<SessionStudent200ResponseInner>]
     */
    @GET("sessions/student")
    suspend fun sessionStudent(@Query("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<SessionStudent200ResponseInner>>

}
