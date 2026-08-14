package rs.tapizlms.sdk.generated.apis

import rs.tapizlms.sdk.generated.infrastructure.CollectionFormats.*
import retrofit2.http.*
import retrofit2.Response
import okhttp3.RequestBody
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

import rs.tapizlms.sdk.generated.models.AuditGetAll200Response
import rs.tapizlms.sdk.generated.models.AuthRegister400Response

interface AuditApi {

    /**
    * enum for parameter action
    */
    @Serializable
    enum class ActionAuditGetAll(val value: kotlin.String) {
        @SerialName(value = "login") login("login"),
        @SerialName(value = "logout") logout("logout"),
        @SerialName(value = "password_reset") password_reset("password_reset"),
        @SerialName(value = "two_factor_enabled") two_factor_enabled("two_factor_enabled"),
        @SerialName(value = "two_factor_disabled") two_factor_disabled("two_factor_disabled"),
        @SerialName(value = "session_created") session_created("session_created"),
        @SerialName(value = "session_updated") session_updated("session_updated"),
        @SerialName(value = "session_deleted") session_deleted("session_deleted"),
        @SerialName(value = "attendance_added") attendance_added("attendance_added"),
        @SerialName(value = "attendance_removed") attendance_removed("attendance_removed"),
        @SerialName(value = "student_activated") student_activated("student_activated"),
        @SerialName(value = "student_deactivated") student_deactivated("student_deactivated"),
        @SerialName(value = "student_approved") student_approved("student_approved"),
        @SerialName(value = "student_faculty_changed") student_faculty_changed("student_faculty_changed"),
        @SerialName(value = "assistant_activated") assistant_activated("assistant_activated"),
        @SerialName(value = "assistant_deactivated") assistant_deactivated("assistant_deactivated"),
        @SerialName(value = "assistant_institution_changed") assistant_institution_changed("assistant_institution_changed"),
        @SerialName(value = "assistant_plan_changed") assistant_plan_changed("assistant_plan_changed"),
        @SerialName(value = "license_issued") license_issued("license_issued"),
        @SerialName(value = "license_activated") license_activated("license_activated"),
        @SerialName(value = "license_revoked") license_revoked("license_revoked"),
        @SerialName(value = "license_deactivated") license_deactivated("license_deactivated"),
        @SerialName(value = "license_reactivated") license_reactivated("license_reactivated"),
        @SerialName(value = "license_extended") license_extended("license_extended"),
        @SerialName(value = "license_upgraded") license_upgraded("license_upgraded"),
        @SerialName(value = "license_expired") license_expired("license_expired"),
        @SerialName(value = "license_sent") license_sent("license_sent"),
        @SerialName(value = "license_deleted") license_deleted("license_deleted"),
        @SerialName(value = "sheet_created") sheet_created("sheet_created"),
        @SerialName(value = "sheet_deleted") sheet_deleted("sheet_deleted"),
        @SerialName(value = "sheet_locked") sheet_locked("sheet_locked"),
        @SerialName(value = "sheet_unlocked") sheet_unlocked("sheet_unlocked"),
        @SerialName(value = "form_created") form_created("form_created"),
        @SerialName(value = "form_deleted") form_deleted("form_deleted"),
        @SerialName(value = "quiz_created") quiz_created("quiz_created"),
        @SerialName(value = "quiz_deleted") quiz_deleted("quiz_deleted"),
        @SerialName(value = "quiz_published") quiz_published("quiz_published"),
        @SerialName(value = "assistant_created") assistant_created("assistant_created"),
        @SerialName(value = "department_created") department_created("department_created"),
        @SerialName(value = "department_archived") department_archived("department_archived"),
        @SerialName(value = "chair_created") chair_created("chair_created"),
        @SerialName(value = "chair_archived") chair_archived("chair_archived"),
        @SerialName(value = "faculty_created") faculty_created("faculty_created"),
        @SerialName(value = "faculty_updated") faculty_updated("faculty_updated"),
        @SerialName(value = "faculty_deleted") faculty_deleted("faculty_deleted"),
        @SerialName(value = "university_created") university_created("university_created"),
        @SerialName(value = "university_updated") university_updated("university_updated"),
        @SerialName(value = "university_deleted") university_deleted("university_deleted"),
        @SerialName(value = "department_updated") department_updated("department_updated"),
        @SerialName(value = "chair_updated") chair_updated("chair_updated"),
        @SerialName(value = "manager_created") manager_created("manager_created"),
        @SerialName(value = "manager_deleted") manager_deleted("manager_deleted"),
        @SerialName(value = "invoice_created") invoice_created("invoice_created"),
        @SerialName(value = "invoice_updated") invoice_updated("invoice_updated"),
        @SerialName(value = "invoice_issued") invoice_issued("invoice_issued"),
        @SerialName(value = "invoice_paid") invoice_paid("invoice_paid"),
        @SerialName(value = "invoice_voided") invoice_voided("invoice_voided"),
        @SerialName(value = "api_contract_version_created") api_contract_version_created("api_contract_version_created"),
        @SerialName(value = "api_contract_version_updated") api_contract_version_updated("api_contract_version_updated"),
        @SerialName(value = "api_contract_change_created") api_contract_change_created("api_contract_change_created"),
        @SerialName(value = "api_change_subscription_updated") api_change_subscription_updated("api_change_subscription_updated"),
        @SerialName(value = "data_quality_run_started") data_quality_run_started("data_quality_run_started"),
        @SerialName(value = "data_quality_exception_updated") data_quality_exception_updated("data_quality_exception_updated"),
        @SerialName(value = "data_quality_remediation_created") data_quality_remediation_created("data_quality_remediation_created"),
        @SerialName(value = "data_quality_remediation_approved") data_quality_remediation_approved("data_quality_remediation_approved"),
        @SerialName(value = "data_quality_remediation_applied") data_quality_remediation_applied("data_quality_remediation_applied"),
        @SerialName(value = "data_quality_remediation_rolled_back") data_quality_remediation_rolled_back("data_quality_remediation_rolled_back")
    }

    /**
     * GET audit
     * 
     * 
     * Responses:
     *  - 200: Success
     *  - 400: Error
     *  - 401: Error
     *  - 403: Error
     *  - 500: Error
     *
     * @param page  (optional, default to 1)
     * @param limit  (optional, default to 50)
     * @param action  (optional)
     * @param universityId  (optional)
     * @param facultyId  (optional)
     * @return [AuditGetAll200Response]
     */
    @GET("audit")
    suspend fun auditGetAll(@Query("page") page: kotlin.Int? = 1, @Query("limit") limit: kotlin.Int? = 50, @Query("action") action: ActionAuditGetAll? = null, @Query("universityId") universityId: kotlin.Int? = null, @Query("facultyId") facultyId: kotlin.Int? = null): Response<AuditGetAll200Response>

}
