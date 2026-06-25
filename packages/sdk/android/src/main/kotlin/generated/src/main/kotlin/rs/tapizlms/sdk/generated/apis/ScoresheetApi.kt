package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.ScoreSheetGet200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetList200ResponseInner
import rs.tapizlms.sdk.generated.models.ScoreSheetSetCell200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetSetCellRequest
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSheet200Response
import rs.tapizlms.sdk.generated.models.ScoreSheetStudentSubjects200ResponseInner

interface ScoresheetApi {
    /**
     * GET score-sheets/{id}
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
     * @return [ScoreSheetGet200Response]
     */
    @GET("score-sheets/{id}")
    suspend fun scoreSheetGet(@Path("id") id: kotlin.Int): Response<ScoreSheetGet200Response>

    /**
     * GET score-sheets/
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
     * @return [kotlin.collections.List<ScoreSheetList200ResponseInner>]
     */
    @GET("score-sheets/")
    suspend fun scoreSheetList(@Query("subjectId") subjectId: kotlin.Int): Response<kotlin.collections.List<ScoreSheetList200ResponseInner>>

    /**
     * PUT score-sheets/cells
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 404: Error
     *  - 423: Error
     *  - 500: Error
     *
     * @param scoreSheetSetCellRequest 
     * @return [ScoreSheetSetCell200Response]
     */
    @PUT("score-sheets/cells")
    suspend fun scoreSheetSetCell(@Body scoreSheetSetCellRequest: ScoreSheetSetCellRequest): Response<ScoreSheetSetCell200Response>

    /**
     * GET score-sheets/student/sheet/{sheetId}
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
     * @param sheetId 
     * @return [ScoreSheetStudentSheet200Response]
     */
    @GET("score-sheets/student/sheet/{sheetId}")
    suspend fun scoreSheetStudentSheet(@Path("sheetId") sheetId: kotlin.Int): Response<ScoreSheetStudentSheet200Response>

    /**
     * GET score-sheets/student/subjects
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @return [kotlin.collections.List<ScoreSheetStudentSubjects200ResponseInner>]
     */
    @GET("score-sheets/student/subjects")
    suspend fun scoreSheetStudentSubjects(): Response<kotlin.collections.List<ScoreSheetStudentSubjects200ResponseInner>>

}
