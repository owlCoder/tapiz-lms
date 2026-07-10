package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.ReportMonthly200Response
import rs.tapizlms.sdk.generated.models.ReportWeekly200Response

interface ReportsApi {
    /**
     * GET reports/monthly
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [ReportMonthly200Response]
     */
    @GET("reports/monthly")
    suspend fun reportMonthly(): Response<ReportMonthly200Response>

    /**
     * GET reports/weekly
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [ReportWeekly200Response]
     */
    @GET("reports/weekly")
    suspend fun reportWeekly(): Response<ReportWeekly200Response>

}
