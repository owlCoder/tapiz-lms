package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AgendaMy200Response
import rs.tapizlms.sdk.generated.models.AuthRegister400Response

interface AgendaApi {
    /**
     * GET agenda/my
     *
     *
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param start  (optional)
     * @param end  (optional)
     * @return [AgendaMy200Response]
     */
    @GET("agenda/my")
    suspend fun agendaMy(@Query("start") start: java.time.OffsetDateTime? = null, @Query("end") end: java.time.OffsetDateTime? = null): Response<AgendaMy200Response>

}
