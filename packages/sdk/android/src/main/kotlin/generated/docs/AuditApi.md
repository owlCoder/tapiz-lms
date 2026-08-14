# AuditApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**auditGetAll**](AuditApi.md#auditGetAll) | **GET** audit |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(AuditApi::class.java)
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 
val action : kotlin.String = action_example // kotlin.String | 
val universityId : kotlin.Int = 56 // kotlin.Int | 
val facultyId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : AuditGetAll200Response = webService.auditGetAll(page, limit, action, universityId, facultyId)
}
```

### Parameters
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| **limit** | **kotlin.Int**|  | [optional] [default to 50] |
| **action** | **kotlin.String**|  | [optional] [enum: login, logout, password_reset, two_factor_enabled, two_factor_disabled, session_created, session_updated, session_deleted, attendance_added, attendance_removed, student_activated, student_deactivated, student_approved, student_faculty_changed, assistant_activated, assistant_deactivated, assistant_institution_changed, assistant_plan_changed, license_issued, license_activated, license_revoked, license_deactivated, license_reactivated, license_extended, license_upgraded, license_expired, license_sent, license_deleted, sheet_created, sheet_deleted, sheet_locked, sheet_unlocked, form_created, form_deleted, quiz_created, quiz_deleted, quiz_published, assistant_created, department_created, department_archived, chair_created, chair_archived, faculty_created, faculty_updated, faculty_deleted, university_created, university_updated, university_deleted, department_updated, chair_updated, manager_created, manager_deleted, invoice_created, invoice_updated, invoice_issued, invoice_paid, invoice_voided, api_contract_version_created, api_contract_version_updated, api_contract_change_created, api_change_subscription_updated, data_quality_run_started, data_quality_exception_updated, data_quality_remediation_created, data_quality_remediation_approved, data_quality_remediation_applied, data_quality_remediation_rolled_back] |
| **universityId** | **kotlin.Int**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **facultyId** | **kotlin.Int**|  | [optional] |

### Return type

[**AuditGetAll200Response**](AuditGetAll200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

