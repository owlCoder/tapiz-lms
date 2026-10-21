package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.TeamMyTeam200Response

interface TeamsApi {
    /**
     * GET teams/subjects/{subjectId}/my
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
     * @return [TeamMyTeam200Response]
     */
    @GET("teams/subjects/{subjectId}/my")
    suspend fun teamMyTeam(@Path("subjectId") subjectId: kotlin.Int): Response<TeamMyTeam200Response>

}
