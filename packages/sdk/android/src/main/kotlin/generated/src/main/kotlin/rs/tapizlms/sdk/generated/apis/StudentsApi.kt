package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuthRegister400Response
import rs.tapizlms.sdk.generated.models.StudentList200Response

interface StudentsApi {

    /**
    * enum for parameter sortDir
    */
    @Serializable
    enum class SortDirStudentList(val value: kotlin.String) {
        @SerialName(value = "asc") asc("asc"),
        @SerialName(value = "desc") desc("desc")
    }

    /**
     * GET students
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 20)
     * @param search  (optional)
     * @param smer  (optional)
     * @param enrollmentYear  (optional)
     * @param sortField  (optional)
     * @param sortDir  (optional, default to SortDir.asc)
     * @return [StudentList200Response]
     */
    @GET("students")
    suspend fun studentList(@Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 20, @Query("search") search: kotlin.String? = null, @Query("smer") smer: kotlin.String? = null, @Query("enrollmentYear") enrollmentYear: kotlin.Int? = null, @Query("sortField") sortField: kotlin.String? = null, @Query("sortDir") sortDir: SortDirStudentList? = SortDirStudentList.asc): Response<StudentList200Response>

}
