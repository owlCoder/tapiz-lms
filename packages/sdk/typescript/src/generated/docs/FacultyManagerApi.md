# FacultyManagerApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**fmActivateAssistant**](#fmactivateassistant) | **PATCH** /faculty-manager/assistants/{id}/activate | |
|[**fmActivateStudent**](#fmactivatestudent) | **PATCH** /faculty-manager/students/{id}/activate | |
|[**fmApproveStudent**](#fmapprovestudent) | **PATCH** /faculty-manager/students/{id}/approve | |
|[**fmAssignAssistantToChair**](#fmassignassistanttochair) | **POST** /faculty-manager/chairs/{id}/assign-assistant | |
|[**fmAssignSubjectDepartment**](#fmassignsubjectdepartment) | **PATCH** /faculty-manager/subjects/{id}/department | |
|[**fmCreateAssistant**](#fmcreateassistant) | **POST** /faculty-manager/assistants | |
|[**fmCreateChair**](#fmcreatechair) | **POST** /faculty-manager/chairs | |
|[**fmCreateDepartment**](#fmcreatedepartment) | **POST** /faculty-manager/departments | |
|[**fmCreateStudyProgram**](#fmcreatestudyprogram) | **POST** /faculty-manager/study-programs | |
|[**fmDeleteChair**](#fmdeletechair) | **DELETE** /faculty-manager/chairs/{id} | |
|[**fmDeleteDepartment**](#fmdeletedepartment) | **DELETE** /faculty-manager/departments/{id} | |
|[**fmGetAnalyticsKpi**](#fmgetanalyticskpi) | **GET** /faculty-manager/analytics/kpi | |
|[**fmGetAssistantById**](#fmgetassistantbyid) | **GET** /faculty-manager/assistants/{id} | |
|[**fmGetAssistantSubjects**](#fmgetassistantsubjects) | **GET** /faculty-manager/assistants/{id}/subjects | |
|[**fmGetAssistantWorkload**](#fmgetassistantworkload) | **GET** /faculty-manager/analytics/assistant-workload | |
|[**fmGetAssistants**](#fmgetassistants) | **GET** /faculty-manager/assistants | |
|[**fmGetChairs**](#fmgetchairs) | **GET** /faculty-manager/departments/{deptId}/chairs | |
|[**fmGetDepartmentAnalytics**](#fmgetdepartmentanalytics) | **GET** /faculty-manager/analytics/departments | |
|[**fmGetDepartmentSubjects**](#fmgetdepartmentsubjects) | **GET** /faculty-manager/subjects | |
|[**fmGetDepartments**](#fmgetdepartments) | **GET** /faculty-manager/departments | |
|[**fmGetHealthScore**](#fmgethealthscore) | **GET** /faculty-manager/analytics/health-score | |
|[**fmGetPendingStudents**](#fmgetpendingstudents) | **GET** /faculty-manager/students/pending | |
|[**fmGetProfile**](#fmgetprofile) | **GET** /faculty-manager/me | |
|[**fmGetStudentById**](#fmgetstudentbyid) | **GET** /faculty-manager/students/{id} | |
|[**fmGetStudents**](#fmgetstudents) | **GET** /faculty-manager/students | |
|[**fmGetStudyPrograms**](#fmgetstudyprograms) | **GET** /faculty-manager/study-programs | |
|[**fmSetStudyProgramActive**](#fmsetstudyprogramactive) | **PATCH** /faculty-manager/study-programs/{id}/activate | |
|[**fmUnassignAssistantFromChair**](#fmunassignassistantfromchair) | **POST** /faculty-manager/chairs/{id}/unassign-assistant | |
|[**fmUpdateAssistant**](#fmupdateassistant) | **PATCH** /faculty-manager/assistants/{id} | |
|[**fmUpdateChair**](#fmupdatechair) | **PATCH** /faculty-manager/chairs/{id} | |
|[**fmUpdateDepartment**](#fmupdatedepartment) | **PATCH** /faculty-manager/departments/{id} | |
|[**fmUpdateStudyProgram**](#fmupdatestudyprogram) | **PATCH** /faculty-manager/study-programs/{id} | |

# **fmActivateAssistant**
> DraftDelete200Response fmActivateAssistant(maintenanceStop200Response)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    MaintenanceStop200Response
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let maintenanceStop200Response: MaintenanceStop200Response; //

const { status, data } = await apiInstance.fmActivateAssistant(
    id,
    maintenanceStop200Response
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **maintenanceStop200Response** | **MaintenanceStop200Response**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmActivateStudent**
> DraftDelete200Response fmActivateStudent(maintenanceStop200Response)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    MaintenanceStop200Response
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let maintenanceStop200Response: MaintenanceStop200Response; //

const { status, data } = await apiInstance.fmActivateStudent(
    id,
    maintenanceStop200Response
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **maintenanceStop200Response** | **MaintenanceStop200Response**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmApproveStudent**
> DraftDelete200Response fmApproveStudent()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.fmApproveStudent(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmAssignAssistantToChair**
> DraftDelete200Response fmAssignAssistantToChair(fmAssignAssistantToChairRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmAssignAssistantToChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmAssignAssistantToChairRequest: FmAssignAssistantToChairRequest; //

const { status, data } = await apiInstance.fmAssignAssistantToChair(
    id,
    fmAssignAssistantToChairRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmAssignAssistantToChairRequest** | **FmAssignAssistantToChairRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmAssignSubjectDepartment**
> DraftDelete200Response fmAssignSubjectDepartment(fmAssignSubjectDepartmentRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmAssignSubjectDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmAssignSubjectDepartmentRequest: FmAssignSubjectDepartmentRequest; //

const { status, data } = await apiInstance.fmAssignSubjectDepartment(
    id,
    fmAssignSubjectDepartmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmAssignSubjectDepartmentRequest** | **FmAssignSubjectDepartmentRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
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

# **fmCreateAssistant**
> FmCreateAssistant201Response fmCreateAssistant(fmCreateAssistantRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmCreateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let fmCreateAssistantRequest: FmCreateAssistantRequest; //

const { status, data } = await apiInstance.fmCreateAssistant(
    fmCreateAssistantRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmCreateAssistantRequest** | **FmCreateAssistantRequest**|  | |


### Return type

**FmCreateAssistant201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmCreateChair**
> InstitutionListChairsByDepartment200ResponseInner fmCreateChair(fmCreateChairRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmCreateChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let fmCreateChairRequest: FmCreateChairRequest; //

const { status, data } = await apiInstance.fmCreateChair(
    fmCreateChairRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmCreateChairRequest** | **FmCreateChairRequest**|  | |


### Return type

**InstitutionListChairsByDepartment200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmCreateDepartment**
> InstitutionListDepartmentsByFaculty200ResponseInner fmCreateDepartment(fmCreateDepartmentRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmCreateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let fmCreateDepartmentRequest: FmCreateDepartmentRequest; //

const { status, data } = await apiInstance.fmCreateDepartment(
    fmCreateDepartmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmCreateDepartmentRequest** | **FmCreateDepartmentRequest**|  | |


### Return type

**InstitutionListDepartmentsByFaculty200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmCreateStudyProgram**
> InstitutionListStudyProgramsByFaculty200ResponseInner fmCreateStudyProgram(fmCreateStudyProgramRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmCreateStudyProgramRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let fmCreateStudyProgramRequest: FmCreateStudyProgramRequest; //

const { status, data } = await apiInstance.fmCreateStudyProgram(
    fmCreateStudyProgramRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmCreateStudyProgramRequest** | **FmCreateStudyProgramRequest**|  | |


### Return type

**InstitutionListStudyProgramsByFaculty200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmDeleteChair**
> DraftDelete200Response fmDeleteChair()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.fmDeleteChair(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmDeleteDepartment**
> DraftDelete200Response fmDeleteDepartment()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.fmDeleteDepartment(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmGetAnalyticsKpi**
> FmGetAnalyticsKpi200Response fmGetAnalyticsKpi()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetAnalyticsKpi();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**FmGetAnalyticsKpi200Response**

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

# **fmGetAssistantById**
> FmCreateAssistant201Response fmGetAssistantById()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.fmGetAssistantById(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**FmCreateAssistant201Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmGetAssistantSubjects**
> Array<SubjectGetAll200ResponseInner> fmGetAssistantSubjects()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.fmGetAssistantSubjects(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**Array<SubjectGetAll200ResponseInner>**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmGetAssistantWorkload**
> Array<FmGetAssistantWorkload200ResponseInner> fmGetAssistantWorkload()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetAssistantWorkload();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FmGetAssistantWorkload200ResponseInner>**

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

# **fmGetAssistants**
> Array<FmGetAssistants200ResponseInner> fmGetAssistants()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetAssistants();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FmGetAssistants200ResponseInner>**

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

# **fmGetChairs**
> Array<InstitutionListChairsByDepartment200ResponseInner> fmGetChairs()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let deptId: number; // (default to undefined)

const { status, data } = await apiInstance.fmGetChairs(
    deptId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **deptId** | [**number**] |  | defaults to undefined|


### Return type

**Array<InstitutionListChairsByDepartment200ResponseInner>**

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

# **fmGetDepartmentAnalytics**
> Array<FmGetDepartmentAnalytics200ResponseInner> fmGetDepartmentAnalytics()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetDepartmentAnalytics();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FmGetDepartmentAnalytics200ResponseInner>**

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

# **fmGetDepartmentSubjects**
> Array<FmGetDepartmentSubjects200ResponseInner> fmGetDepartmentSubjects()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let studyProgramId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.fmGetDepartmentSubjects(
    studyProgramId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **studyProgramId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**Array<FmGetDepartmentSubjects200ResponseInner>**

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

# **fmGetDepartments**
> Array<InstitutionListDepartmentsByFaculty200ResponseInner> fmGetDepartments()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetDepartments();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<InstitutionListDepartmentsByFaculty200ResponseInner>**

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

# **fmGetHealthScore**
> FmGetHealthScore200Response fmGetHealthScore()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetHealthScore();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**FmGetHealthScore200Response**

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

# **fmGetPendingStudents**
> Array<FmGetStudents200ResponseInner> fmGetPendingStudents()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetPendingStudents();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FmGetStudents200ResponseInner>**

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

# **fmGetProfile**
> FmGetProfile200Response fmGetProfile()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetProfile();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**FmGetProfile200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmGetStudentById**
> StudentUpdate200Response fmGetStudentById()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.fmGetStudentById(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**StudentUpdate200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmGetStudents**
> Array<FmGetStudents200ResponseInner> fmGetStudents()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetStudents();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FmGetStudents200ResponseInner>**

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

# **fmGetStudyPrograms**
> Array<InstitutionListStudyProgramsByFaculty200ResponseInner> fmGetStudyPrograms()


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

const { status, data } = await apiInstance.fmGetStudyPrograms();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<InstitutionListStudyProgramsByFaculty200ResponseInner>**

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

# **fmSetStudyProgramActive**
> InstitutionListStudyProgramsByFaculty200ResponseInner fmSetStudyProgramActive(maintenanceStop200Response)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    MaintenanceStop200Response
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let maintenanceStop200Response: MaintenanceStop200Response; //

const { status, data } = await apiInstance.fmSetStudyProgramActive(
    id,
    maintenanceStop200Response
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **maintenanceStop200Response** | **MaintenanceStop200Response**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListStudyProgramsByFaculty200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmUnassignAssistantFromChair**
> DraftDelete200Response fmUnassignAssistantFromChair(fmUnassignAssistantFromChairRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmUnassignAssistantFromChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmUnassignAssistantFromChairRequest: FmUnassignAssistantFromChairRequest; //

const { status, data } = await apiInstance.fmUnassignAssistantFromChair(
    id,
    fmUnassignAssistantFromChairRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmUnassignAssistantFromChairRequest** | **FmUnassignAssistantFromChairRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmUpdateAssistant**
> DraftDelete200Response fmUpdateAssistant(fmUpdateAssistantRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmUpdateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmUpdateAssistantRequest: FmUpdateAssistantRequest; //

const { status, data } = await apiInstance.fmUpdateAssistant(
    id,
    fmUpdateAssistantRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmUpdateAssistantRequest** | **FmUpdateAssistantRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmUpdateChair**
> InstitutionListChairsByDepartment200ResponseInner fmUpdateChair(fmUpdateDepartmentRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmUpdateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmUpdateDepartmentRequest: FmUpdateDepartmentRequest; //

const { status, data } = await apiInstance.fmUpdateChair(
    id,
    fmUpdateDepartmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmUpdateDepartmentRequest** | **FmUpdateDepartmentRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListChairsByDepartment200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmUpdateDepartment**
> InstitutionListDepartmentsByFaculty200ResponseInner fmUpdateDepartment(fmUpdateDepartmentRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmUpdateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmUpdateDepartmentRequest: FmUpdateDepartmentRequest; //

const { status, data } = await apiInstance.fmUpdateDepartment(
    id,
    fmUpdateDepartmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmUpdateDepartmentRequest** | **FmUpdateDepartmentRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListDepartmentsByFaculty200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **fmUpdateStudyProgram**
> InstitutionListStudyProgramsByFaculty200ResponseInner fmUpdateStudyProgram(fmUpdateStudyProgramRequest)


### Example

```typescript
import {
    FacultyManagerApi,
    Configuration,
    FmUpdateStudyProgramRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FacultyManagerApi(configuration);

let id: number; // (default to undefined)
let fmUpdateStudyProgramRequest: FmUpdateStudyProgramRequest; //

const { status, data } = await apiInstance.fmUpdateStudyProgram(
    id,
    fmUpdateStudyProgramRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmUpdateStudyProgramRequest** | **FmUpdateStudyProgramRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListStudyProgramsByFaculty200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

