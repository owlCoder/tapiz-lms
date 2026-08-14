# AuditApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**auditGetAll**](#auditgetall) | **GET** /audit | |
|[**auditGetForFaculty**](#auditgetforfaculty) | **GET** /audit/my-faculty | |

# **auditGetAll**
> AuditGetAll200Response auditGetAll()


### Example

```typescript
import {
    AuditApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuditApi(configuration);

let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 50)
let action: 'login' | 'logout' | 'password_reset' | 'two_factor_enabled' | 'two_factor_disabled' | 'session_created' | 'session_updated' | 'session_deleted' | 'attendance_added' | 'attendance_removed' | 'student_activated' | 'student_deactivated' | 'student_approved' | 'student_faculty_changed' | 'assistant_activated' | 'assistant_deactivated' | 'assistant_institution_changed' | 'assistant_plan_changed' | 'license_issued' | 'license_activated' | 'license_revoked' | 'license_deactivated' | 'license_reactivated' | 'license_extended' | 'license_upgraded' | 'license_expired' | 'license_sent' | 'license_deleted' | 'sheet_created' | 'sheet_deleted' | 'sheet_locked' | 'sheet_unlocked' | 'form_created' | 'form_deleted' | 'quiz_created' | 'quiz_deleted' | 'quiz_published' | 'assistant_created' | 'department_created' | 'department_archived' | 'chair_created' | 'chair_archived' | 'faculty_created' | 'faculty_updated' | 'faculty_deleted' | 'university_created' | 'university_updated' | 'university_deleted' | 'department_updated' | 'chair_updated' | 'manager_created' | 'manager_deleted' | 'invoice_created' | 'invoice_updated' | 'invoice_issued' | 'invoice_paid' | 'invoice_voided' | 'api_contract_version_created' | 'api_contract_version_updated' | 'api_contract_change_created' | 'api_change_subscription_updated' | 'data_quality_run_started' | 'data_quality_exception_updated' | 'data_quality_remediation_created' | 'data_quality_remediation_approved' | 'data_quality_remediation_applied' | 'data_quality_remediation_rolled_back'; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.auditGetAll(
    page,
    limit,
    action,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 50|
| **action** | [**&#39;login&#39; | &#39;logout&#39; | &#39;password_reset&#39; | &#39;two_factor_enabled&#39; | &#39;two_factor_disabled&#39; | &#39;session_created&#39; | &#39;session_updated&#39; | &#39;session_deleted&#39; | &#39;attendance_added&#39; | &#39;attendance_removed&#39; | &#39;student_activated&#39; | &#39;student_deactivated&#39; | &#39;student_approved&#39; | &#39;student_faculty_changed&#39; | &#39;assistant_activated&#39; | &#39;assistant_deactivated&#39; | &#39;assistant_institution_changed&#39; | &#39;assistant_plan_changed&#39; | &#39;license_issued&#39; | &#39;license_activated&#39; | &#39;license_revoked&#39; | &#39;license_deactivated&#39; | &#39;license_reactivated&#39; | &#39;license_extended&#39; | &#39;license_upgraded&#39; | &#39;license_expired&#39; | &#39;license_sent&#39; | &#39;license_deleted&#39; | &#39;sheet_created&#39; | &#39;sheet_deleted&#39; | &#39;sheet_locked&#39; | &#39;sheet_unlocked&#39; | &#39;form_created&#39; | &#39;form_deleted&#39; | &#39;quiz_created&#39; | &#39;quiz_deleted&#39; | &#39;quiz_published&#39; | &#39;assistant_created&#39; | &#39;department_created&#39; | &#39;department_archived&#39; | &#39;chair_created&#39; | &#39;chair_archived&#39; | &#39;faculty_created&#39; | &#39;faculty_updated&#39; | &#39;faculty_deleted&#39; | &#39;university_created&#39; | &#39;university_updated&#39; | &#39;university_deleted&#39; | &#39;department_updated&#39; | &#39;chair_updated&#39; | &#39;manager_created&#39; | &#39;manager_deleted&#39; | &#39;invoice_created&#39; | &#39;invoice_updated&#39; | &#39;invoice_issued&#39; | &#39;invoice_paid&#39; | &#39;invoice_voided&#39; | &#39;api_contract_version_created&#39; | &#39;api_contract_version_updated&#39; | &#39;api_contract_change_created&#39; | &#39;api_change_subscription_updated&#39; | &#39;data_quality_run_started&#39; | &#39;data_quality_exception_updated&#39; | &#39;data_quality_remediation_created&#39; | &#39;data_quality_remediation_approved&#39; | &#39;data_quality_remediation_applied&#39; | &#39;data_quality_remediation_rolled_back&#39;**]**Array<&#39;login&#39; &#124; &#39;logout&#39; &#124; &#39;password_reset&#39; &#124; &#39;two_factor_enabled&#39; &#124; &#39;two_factor_disabled&#39; &#124; &#39;session_created&#39; &#124; &#39;session_updated&#39; &#124; &#39;session_deleted&#39; &#124; &#39;attendance_added&#39; &#124; &#39;attendance_removed&#39; &#124; &#39;student_activated&#39; &#124; &#39;student_deactivated&#39; &#124; &#39;student_approved&#39; &#124; &#39;student_faculty_changed&#39; &#124; &#39;assistant_activated&#39; &#124; &#39;assistant_deactivated&#39; &#124; &#39;assistant_institution_changed&#39; &#124; &#39;assistant_plan_changed&#39; &#124; &#39;license_issued&#39; &#124; &#39;license_activated&#39; &#124; &#39;license_revoked&#39; &#124; &#39;license_deactivated&#39; &#124; &#39;license_reactivated&#39; &#124; &#39;license_extended&#39; &#124; &#39;license_upgraded&#39; &#124; &#39;license_expired&#39; &#124; &#39;license_sent&#39; &#124; &#39;license_deleted&#39; &#124; &#39;sheet_created&#39; &#124; &#39;sheet_deleted&#39; &#124; &#39;sheet_locked&#39; &#124; &#39;sheet_unlocked&#39; &#124; &#39;form_created&#39; &#124; &#39;form_deleted&#39; &#124; &#39;quiz_created&#39; &#124; &#39;quiz_deleted&#39; &#124; &#39;quiz_published&#39; &#124; &#39;assistant_created&#39; &#124; &#39;department_created&#39; &#124; &#39;department_archived&#39; &#124; &#39;chair_created&#39; &#124; &#39;chair_archived&#39; &#124; &#39;faculty_created&#39; &#124; &#39;faculty_updated&#39; &#124; &#39;faculty_deleted&#39; &#124; &#39;university_created&#39; &#124; &#39;university_updated&#39; &#124; &#39;university_deleted&#39; &#124; &#39;department_updated&#39; &#124; &#39;chair_updated&#39; &#124; &#39;manager_created&#39; &#124; &#39;manager_deleted&#39; &#124; &#39;invoice_created&#39; &#124; &#39;invoice_updated&#39; &#124; &#39;invoice_issued&#39; &#124; &#39;invoice_paid&#39; &#124; &#39;invoice_voided&#39; &#124; &#39;api_contract_version_created&#39; &#124; &#39;api_contract_version_updated&#39; &#124; &#39;api_contract_change_created&#39; &#124; &#39;api_change_subscription_updated&#39; &#124; &#39;data_quality_run_started&#39; &#124; &#39;data_quality_exception_updated&#39; &#124; &#39;data_quality_remediation_created&#39; &#124; &#39;data_quality_remediation_approved&#39; &#124; &#39;data_quality_remediation_applied&#39; &#124; &#39;data_quality_remediation_rolled_back&#39;>** |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**AuditGetAll200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **auditGetForFaculty**
> AuditGetAll200Response auditGetForFaculty()


### Example

```typescript
import {
    AuditApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuditApi(configuration);

let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 50)
let action: 'login' | 'logout' | 'password_reset' | 'two_factor_enabled' | 'two_factor_disabled' | 'session_created' | 'session_updated' | 'session_deleted' | 'attendance_added' | 'attendance_removed' | 'student_activated' | 'student_deactivated' | 'student_approved' | 'student_faculty_changed' | 'assistant_activated' | 'assistant_deactivated' | 'assistant_institution_changed' | 'assistant_plan_changed' | 'license_issued' | 'license_activated' | 'license_revoked' | 'license_deactivated' | 'license_reactivated' | 'license_extended' | 'license_upgraded' | 'license_expired' | 'license_sent' | 'license_deleted' | 'sheet_created' | 'sheet_deleted' | 'sheet_locked' | 'sheet_unlocked' | 'form_created' | 'form_deleted' | 'quiz_created' | 'quiz_deleted' | 'quiz_published' | 'assistant_created' | 'department_created' | 'department_archived' | 'chair_created' | 'chair_archived' | 'faculty_created' | 'faculty_updated' | 'faculty_deleted' | 'university_created' | 'university_updated' | 'university_deleted' | 'department_updated' | 'chair_updated' | 'manager_created' | 'manager_deleted' | 'invoice_created' | 'invoice_updated' | 'invoice_issued' | 'invoice_paid' | 'invoice_voided' | 'api_contract_version_created' | 'api_contract_version_updated' | 'api_contract_change_created' | 'api_change_subscription_updated' | 'data_quality_run_started' | 'data_quality_exception_updated' | 'data_quality_remediation_created' | 'data_quality_remediation_approved' | 'data_quality_remediation_applied' | 'data_quality_remediation_rolled_back'; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.auditGetForFaculty(
    page,
    limit,
    action,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 50|
| **action** | [**&#39;login&#39; | &#39;logout&#39; | &#39;password_reset&#39; | &#39;two_factor_enabled&#39; | &#39;two_factor_disabled&#39; | &#39;session_created&#39; | &#39;session_updated&#39; | &#39;session_deleted&#39; | &#39;attendance_added&#39; | &#39;attendance_removed&#39; | &#39;student_activated&#39; | &#39;student_deactivated&#39; | &#39;student_approved&#39; | &#39;student_faculty_changed&#39; | &#39;assistant_activated&#39; | &#39;assistant_deactivated&#39; | &#39;assistant_institution_changed&#39; | &#39;assistant_plan_changed&#39; | &#39;license_issued&#39; | &#39;license_activated&#39; | &#39;license_revoked&#39; | &#39;license_deactivated&#39; | &#39;license_reactivated&#39; | &#39;license_extended&#39; | &#39;license_upgraded&#39; | &#39;license_expired&#39; | &#39;license_sent&#39; | &#39;license_deleted&#39; | &#39;sheet_created&#39; | &#39;sheet_deleted&#39; | &#39;sheet_locked&#39; | &#39;sheet_unlocked&#39; | &#39;form_created&#39; | &#39;form_deleted&#39; | &#39;quiz_created&#39; | &#39;quiz_deleted&#39; | &#39;quiz_published&#39; | &#39;assistant_created&#39; | &#39;department_created&#39; | &#39;department_archived&#39; | &#39;chair_created&#39; | &#39;chair_archived&#39; | &#39;faculty_created&#39; | &#39;faculty_updated&#39; | &#39;faculty_deleted&#39; | &#39;university_created&#39; | &#39;university_updated&#39; | &#39;university_deleted&#39; | &#39;department_updated&#39; | &#39;chair_updated&#39; | &#39;manager_created&#39; | &#39;manager_deleted&#39; | &#39;invoice_created&#39; | &#39;invoice_updated&#39; | &#39;invoice_issued&#39; | &#39;invoice_paid&#39; | &#39;invoice_voided&#39; | &#39;api_contract_version_created&#39; | &#39;api_contract_version_updated&#39; | &#39;api_contract_change_created&#39; | &#39;api_change_subscription_updated&#39; | &#39;data_quality_run_started&#39; | &#39;data_quality_exception_updated&#39; | &#39;data_quality_remediation_created&#39; | &#39;data_quality_remediation_approved&#39; | &#39;data_quality_remediation_applied&#39; | &#39;data_quality_remediation_rolled_back&#39;**]**Array<&#39;login&#39; &#124; &#39;logout&#39; &#124; &#39;password_reset&#39; &#124; &#39;two_factor_enabled&#39; &#124; &#39;two_factor_disabled&#39; &#124; &#39;session_created&#39; &#124; &#39;session_updated&#39; &#124; &#39;session_deleted&#39; &#124; &#39;attendance_added&#39; &#124; &#39;attendance_removed&#39; &#124; &#39;student_activated&#39; &#124; &#39;student_deactivated&#39; &#124; &#39;student_approved&#39; &#124; &#39;student_faculty_changed&#39; &#124; &#39;assistant_activated&#39; &#124; &#39;assistant_deactivated&#39; &#124; &#39;assistant_institution_changed&#39; &#124; &#39;assistant_plan_changed&#39; &#124; &#39;license_issued&#39; &#124; &#39;license_activated&#39; &#124; &#39;license_revoked&#39; &#124; &#39;license_deactivated&#39; &#124; &#39;license_reactivated&#39; &#124; &#39;license_extended&#39; &#124; &#39;license_upgraded&#39; &#124; &#39;license_expired&#39; &#124; &#39;license_sent&#39; &#124; &#39;license_deleted&#39; &#124; &#39;sheet_created&#39; &#124; &#39;sheet_deleted&#39; &#124; &#39;sheet_locked&#39; &#124; &#39;sheet_unlocked&#39; &#124; &#39;form_created&#39; &#124; &#39;form_deleted&#39; &#124; &#39;quiz_created&#39; &#124; &#39;quiz_deleted&#39; &#124; &#39;quiz_published&#39; &#124; &#39;assistant_created&#39; &#124; &#39;department_created&#39; &#124; &#39;department_archived&#39; &#124; &#39;chair_created&#39; &#124; &#39;chair_archived&#39; &#124; &#39;faculty_created&#39; &#124; &#39;faculty_updated&#39; &#124; &#39;faculty_deleted&#39; &#124; &#39;university_created&#39; &#124; &#39;university_updated&#39; &#124; &#39;university_deleted&#39; &#124; &#39;department_updated&#39; &#124; &#39;chair_updated&#39; &#124; &#39;manager_created&#39; &#124; &#39;manager_deleted&#39; &#124; &#39;invoice_created&#39; &#124; &#39;invoice_updated&#39; &#124; &#39;invoice_issued&#39; &#124; &#39;invoice_paid&#39; &#124; &#39;invoice_voided&#39; &#124; &#39;api_contract_version_created&#39; &#124; &#39;api_contract_version_updated&#39; &#124; &#39;api_contract_change_created&#39; &#124; &#39;api_change_subscription_updated&#39; &#124; &#39;data_quality_run_started&#39; &#124; &#39;data_quality_exception_updated&#39; &#124; &#39;data_quality_remediation_created&#39; &#124; &#39;data_quality_remediation_approved&#39; &#124; &#39;data_quality_remediation_applied&#39; &#124; &#39;data_quality_remediation_rolled_back&#39;>** |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**AuditGetAll200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

