package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.FormGetMyResponse200Response
import rs.tapizlms.sdk.generated.models.FormGetStudentView200Response
import rs.tapizlms.sdk.generated.models.FormListOpenForSubject200ResponseInner
import rs.tapizlms.sdk.generated.models.FormSubmitAuth201Response
import rs.tapizlms.sdk.generated.models.FormSubmitAuthRequest

interface FormsApi {
    /**
     * GET forms/{id}/my-response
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
     * @return [FormGetMyResponse200Response]
     */
    @GET("forms/{id}/my-response")
    suspend fun formGetMyResponse(@Path("id") id: kotlin.Int): Response<FormGetMyResponse200Response>

    /**
     * GET forms/{id}/student-view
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
     * @return [FormGetStudentView200Response]
     */
    @GET("forms/{id}/student-view")
    suspend fun formGetStudentView(@Path("id") id: kotlin.Int): Response<FormGetStudentView200Response>

    /**
     * GET forms/subject/{subjectId}/open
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
     * @return [kotlin.collections.List<FormListOpenForSubject200ResponseInner>]
     */
    @GET("forms/subject/{subjectId}/open")
    suspend fun formListOpenForSubject(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<FormListOpenForSubject200ResponseInner>>

    /**
     * POST forms/{id}/submit-auth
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
     * @param formSubmitAuthRequest 
     * @return [FormSubmitAuth201Response]
     */
    @POST("forms/{id}/submit-auth")
    suspend fun formSubmitAuth(@Path("id") id: kotlin.Int, @Body formSubmitAuthRequest: FormSubmitAuthRequest): Response<FormSubmitAuth201Response>

}
