package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.BillingAnalytics200Response
import rs.tapizlms.sdk.generated.models.BillingCreateDraft201Response
import rs.tapizlms.sdk.generated.models.BillingCreateDraftRequest
import rs.tapizlms.sdk.generated.models.BillingGet200Response
import rs.tapizlms.sdk.generated.models.BillingList200ResponseInner
import rs.tapizlms.sdk.generated.models.BillingMarkPaidRequest
import rs.tapizlms.sdk.generated.models.BillingUsage200Response
import rs.tapizlms.sdk.generated.models.BillingUsageForecast200Response
import rs.tapizlms.sdk.generated.models.BillingVoidRequest

interface BillingApi {
    /**
     * GET admin/billing/analytics
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param months  (optional)
     * @return [BillingAnalytics200Response]
     */
    @GET("admin/billing/analytics")
    suspend fun billingAnalytics(@Query("months") months: kotlin.Int? = null): Response<BillingAnalytics200Response>

    /**
     * POST admin/billing
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param billingCreateDraftRequest 
     * @return [BillingCreateDraft201Response]
     */
    @POST("admin/billing")
    suspend fun billingCreateDraft(@Body billingCreateDraftRequest: BillingCreateDraftRequest): Response<BillingCreateDraft201Response>

    /**
     * GET admin/billing/{id}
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
     * @return [BillingGet200Response]
     */
    @GET("admin/billing/{id}")
    suspend fun billingGet(@Path("id") id: kotlin.Int): Response<BillingGet200Response>

    /**
     * POST admin/billing/{id}/issue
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
     * @return [BillingCreateDraft201Response]
     */
    @POST("admin/billing/{id}/issue")
    suspend fun billingIssue(@Path("id") id: kotlin.Int): Response<BillingCreateDraft201Response>


    /**
    * enum for parameter status
    */
    @Serializable
    enum class StatusBillingList(val value: kotlin.String) {
        @SerialName(value = "draft") draft("draft"),
        @SerialName(value = "issued") issued("issued"),
        @SerialName(value = "paid") paid("paid"),
        @SerialName(value = "void") void("void")
    }


    /**
    * enum for parameter boundType
    */
    @Serializable
    enum class BoundTypeBillingList(val value: kotlin.String) {
        @SerialName(value = "faculty") faculty("faculty"),
        @SerialName(value = "university") university("university")
    }

    /**
     * GET admin/billing
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param status  (optional)
     * @param licenseId  (optional)
     * @param boundType  (optional)
     * @param boundId  (optional)
     * @param year  (optional)
     * @param search  (optional)
     * @return [kotlin.collections.List<BillingList200ResponseInner>]
     */
    @GET("admin/billing")
    suspend fun billingList(@Query("status") status: StatusBillingList? = null, @Query("licenseId") licenseId: kotlin.Int? = null, @Query("boundType") boundType: BoundTypeBillingList? = null, @Query("boundId") boundId: kotlin.Int? = null, @Query("year") year: kotlin.Int? = null, @Query("search") search: kotlin.String? = null): Response<kotlin.collections.List<BillingList200ResponseInner>>

    /**
     * POST admin/billing/{id}/mark-paid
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
     * @param billingMarkPaidRequest 
     * @return [BillingCreateDraft201Response]
     */
    @POST("admin/billing/{id}/mark-paid")
    suspend fun billingMarkPaid(@Path("id") id: kotlin.Int, @Body billingMarkPaidRequest: BillingMarkPaidRequest): Response<BillingCreateDraft201Response>

    /**
     * POST admin/billing/{id}/regenerate-pdf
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
     * @return [BillingList200ResponseInner]
     */
    @POST("admin/billing/{id}/regenerate-pdf")
    suspend fun billingRegeneratePdf(@Path("id") id: kotlin.Int): Response<BillingList200ResponseInner>

    /**
     * PUT admin/billing/{id}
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
     * @param billingCreateDraftRequest 
     * @return [BillingCreateDraft201Response]
     */
    @PUT("admin/billing/{id}")
    suspend fun billingUpdateDraft(@Path("id") id: kotlin.Int, @Body billingCreateDraftRequest: BillingCreateDraftRequest): Response<BillingCreateDraft201Response>


    /**
    * enum for parameter boundType
    */
    @Serializable
    enum class BoundTypeBillingUsage(val value: kotlin.String) {
        @SerialName(value = "faculty") faculty("faculty"),
        @SerialName(value = "university") university("university")
    }

    /**
     * GET admin/billing/usage/{boundType}/{boundId}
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
     * @param boundType 
     * @param boundId 
     * @return [BillingUsage200Response]
     */
    @GET("admin/billing/usage/{boundType}/{boundId}")
    suspend fun billingUsage(@Path("boundType") boundType: kotlin.String, @Path("boundId") boundId: kotlin.Int): Response<BillingUsage200Response>


    /**
    * enum for parameter boundType
    */
    @Serializable
    enum class BoundTypeBillingUsageForecast(val value: kotlin.String) {
        @SerialName(value = "faculty") faculty("faculty"),
        @SerialName(value = "university") university("university")
    }

    /**
     * GET admin/billing/usage/{boundType}/{boundId}/forecast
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
     * @param boundType 
     * @param boundId 
     * @return [BillingUsageForecast200Response]
     */
    @GET("admin/billing/usage/{boundType}/{boundId}/forecast")
    suspend fun billingUsageForecast(@Path("boundType") boundType: kotlin.String, @Path("boundId") boundId: kotlin.Int): Response<BillingUsageForecast200Response>

    /**
     * POST admin/billing/{id}/void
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
     * @param billingVoidRequest 
     * @return [BillingCreateDraft201Response]
     */
    @POST("admin/billing/{id}/void")
    suspend fun billingVoid(@Path("id") id: kotlin.Int, @Body billingVoidRequest: BillingVoidRequest): Response<BillingCreateDraft201Response>

}
