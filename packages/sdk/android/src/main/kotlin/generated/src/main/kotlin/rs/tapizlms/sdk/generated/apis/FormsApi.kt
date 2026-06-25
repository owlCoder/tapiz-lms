package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.FormListOpenForSubject200ResponseInner

interface FormsApi {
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

}
