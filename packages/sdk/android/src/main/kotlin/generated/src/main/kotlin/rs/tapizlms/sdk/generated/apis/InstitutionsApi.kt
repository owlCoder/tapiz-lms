package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListStudyProgramsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner

interface InstitutionsApi {
    /**
     * GET institutions/universities/{univId}/faculties
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *
     * @param univId 
     * @return [kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner>]
     */
    @GET("institutions/universities/{univId}/faculties")
    suspend fun institutionListFacultiesByUniversity(@Path("univId") univId: kotlin.Int): Response<kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner>>

    /**
     * GET institutions/faculties/{facId}/study-programs
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 500: Error
     *
     * @param facId 
     * @return [kotlin.collections.List<InstitutionListStudyProgramsByFaculty200ResponseInner>]
     */
    @GET("institutions/faculties/{facId}/study-programs")
    suspend fun institutionListStudyProgramsByFaculty(@Path("facId") facId: kotlin.Int): Response<kotlin.collections.List<InstitutionListStudyProgramsByFaculty200ResponseInner>>

    /**
     * GET institutions/universities
     * 
     * 
     * Responses:
     *  - 200: Success
     *
     * @return [kotlin.collections.List<InstitutionListUniversities200ResponseInner>]
     */
    @GET("institutions/universities")
    suspend fun institutionListUniversities(): Response<kotlin.collections.List<InstitutionListUniversities200ResponseInner>>

}
