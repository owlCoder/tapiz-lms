package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.NewsDelete200Response
import rs.tapizlms.sdk.generated.models.TeamAddMembersBulk200Response
import rs.tapizlms.sdk.generated.models.TeamAddMembersBulkRequest
import rs.tapizlms.sdk.generated.models.TeamCreateRequest
import rs.tapizlms.sdk.generated.models.TeamList200ResponseInner
import rs.tapizlms.sdk.generated.models.TeamMyTeam200Response
import rs.tapizlms.sdk.generated.models.TeamRenameRequest

interface TeamsApi {
    /**
     * POST teams/{teamId}/members/bulk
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
     * @param teamId 
     * @param teamAddMembersBulkRequest 
     * @return [TeamAddMembersBulk200Response]
     */
    @POST("teams/{teamId}/members/bulk")
    suspend fun teamAddMembersBulk(@Path("teamId") teamId: kotlin.Int, @Body teamAddMembersBulkRequest: TeamAddMembersBulkRequest): Response<TeamAddMembersBulk200Response>

    /**
     * POST teams/subjects/{subjectId}
     * 
     * 
     * Responses:
     *  - 201: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param subjectId 
     * @param teamCreateRequest 
     * @return [TeamList200ResponseInner]
     */
    @POST("teams/subjects/{subjectId}")
    suspend fun teamCreate(@Path("subjectId") subjectId: kotlin.Int, @Body teamCreateRequest: TeamCreateRequest): Response<TeamList200ResponseInner>

    /**
     * DELETE teams/{teamId}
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
     * @param teamId 
     * @return [NewsDelete200Response]
     */
    @DELETE("teams/{teamId}")
    suspend fun teamDelete(@Path("teamId") teamId: kotlin.Int): Response<NewsDelete200Response>

    /**
     * GET teams/subjects/{subjectId}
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
     * @return [kotlin.collections.List<TeamList200ResponseInner>]
     */
    @GET("teams/subjects/{subjectId}")
    suspend fun teamList(@Path("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<TeamList200ResponseInner>>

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

    /**
     * DELETE teams/{teamId}/members/{studentId}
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
     * @param teamId 
     * @param studentId 
     * @return [TeamList200ResponseInner]
     */
    @DELETE("teams/{teamId}/members/{studentId}")
    suspend fun teamRemoveMember(@Path("teamId") teamId: kotlin.Int, @Path("studentId") studentId: kotlin.Int): Response<TeamList200ResponseInner>

    /**
     * PATCH teams/{teamId}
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
     * @param teamId 
     * @param teamRenameRequest 
     * @return [TeamList200ResponseInner]
     */
    @PATCH("teams/{teamId}")
    suspend fun teamRename(@Path("teamId") teamId: kotlin.Int, @Body teamRenameRequest: TeamRenameRequest): Response<TeamList200ResponseInner>

}
