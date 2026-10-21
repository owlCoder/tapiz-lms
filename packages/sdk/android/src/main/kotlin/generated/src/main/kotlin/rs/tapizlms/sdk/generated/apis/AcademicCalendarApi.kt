package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AcademicCalendarList200Response
import rs.tapizlms.sdk.generated.models.AuthRegister400Response

interface AcademicCalendarApi {
    /**
     * GET academic-calendar
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param universityId  (optional)
     * @param facultyId  (optional)
     * @param startsAt  (optional)
     * @param endsAt  (optional)
     * @param academicYear  (optional)
     * @return [AcademicCalendarList200Response]
     */
    @GET("academic-calendar")
    suspend fun academicCalendarList(@Query("universityId") universityId: kotlin.Int? = null, @Query("facultyId") facultyId: kotlin.Int? = null, @Query("startsAt") startsAt: java.time.OffsetDateTime? = null, @Query("endsAt") endsAt: java.time.OffsetDateTime? = null, @Query("academicYear") academicYear: kotlin.String? = null): Response<AcademicCalendarList200Response>

}
