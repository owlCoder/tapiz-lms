package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.PlanCatalog200Response

interface PlanApi {
    /**
     * GET plans/catalog
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 500: Error
     *
     * @return [PlanCatalog200Response]
     */
    @GET("plans/catalog")
    suspend fun planCatalog(): Response<PlanCatalog200Response>

}
