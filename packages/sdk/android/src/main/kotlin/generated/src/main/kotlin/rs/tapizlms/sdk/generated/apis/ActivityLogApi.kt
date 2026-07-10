package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.ActivityLogMy200Response
import rs.tapizlms.sdk.generated.models.AuthRegister400Response

interface ActivityLogApi {
    /**
     * GET activity-log/my
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param days  (optional, default to 7)
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 5)
     * @return [ActivityLogMy200Response]
     */
    @GET("activity-log/my")
    suspend fun activityLogMy(@Query("days") days: kotlin.Int? = 7, @Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 5): Response<ActivityLogMy200Response>

}
