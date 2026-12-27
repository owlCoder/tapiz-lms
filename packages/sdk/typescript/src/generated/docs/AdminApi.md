# AdminApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**adminInstitutionArchiveChair**](#admininstitutionarchivechair) | **PATCH** /institutions/admin/chairs/{id}/archive | |
|[**adminInstitutionArchiveDepartment**](#admininstitutionarchivedepartment) | **PATCH** /institutions/admin/departments/{id}/archive | |
|[**adminInstitutionCreateChair**](#admininstitutioncreatechair) | **POST** /institutions/admin/chairs | |
|[**adminInstitutionCreateDepartment**](#admininstitutioncreatedepartment) | **POST** /institutions/admin/departments | |
|[**adminInstitutionCreateFaculty**](#admininstitutioncreatefaculty) | **POST** /institutions/admin/faculties | |
|[**adminInstitutionCreateUniversity**](#admininstitutioncreateuniversity) | **POST** /institutions/admin/universities | |
|[**adminInstitutionDeleteChair**](#admininstitutiondeletechair) | **DELETE** /institutions/admin/chairs/{id} | |
|[**adminInstitutionDeleteDepartment**](#admininstitutiondeletedepartment) | **DELETE** /institutions/admin/departments/{id} | |
|[**adminInstitutionDeleteFaculty**](#admininstitutiondeletefaculty) | **DELETE** /institutions/admin/faculties/{id} | |
|[**adminInstitutionDeleteUniversity**](#admininstitutiondeleteuniversity) | **DELETE** /institutions/admin/universities/{id} | |
|[**adminInstitutionListChairsByDepartment**](#admininstitutionlistchairsbydepartment) | **GET** /institutions/admin/departments/{deptId}/chairs | |
|[**adminInstitutionListDepartmentsByFaculty**](#admininstitutionlistdepartmentsbyfaculty) | **GET** /institutions/admin/faculties/{facId}/departments | |
|[**adminInstitutionUpdateChair**](#admininstitutionupdatechair) | **PATCH** /institutions/admin/chairs/{id} | |
|[**adminInstitutionUpdateDepartment**](#admininstitutionupdatedepartment) | **PATCH** /institutions/admin/departments/{id} | |
|[**adminInstitutionUpdateFaculty**](#admininstitutionupdatefaculty) | **PATCH** /institutions/admin/faculties/{id} | |
|[**adminInstitutionUpdateUniversity**](#admininstitutionupdateuniversity) | **PATCH** /institutions/admin/universities/{id} | |
|[**departmentQuotaGet**](#departmentquotaget) | **GET** /admin/departments/{departmentId}/quota | |
|[**departmentQuotaUpsert**](#departmentquotaupsert) | **PUT** /admin/departments/{departmentId}/quota | |
|[**departmentUsageList**](#departmentusagelist) | **GET** /admin/faculties/{facultyId}/department-usage | |
|[**studentImportCommit**](#studentimportcommit) | **POST** /admin/students/import/commit | |
|[**studentImportPreview**](#studentimportpreview) | **POST** /admin/students/import/preview | |

# **adminInstitutionArchiveChair**
> InstitutionListChairsByDepartment200ResponseInner adminInstitutionArchiveChair(fmActivateAssistantRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)
let fmActivateAssistantRequest: FmActivateAssistantRequest; //

const { status, data } = await apiInstance.adminInstitutionArchiveChair(
    id,
    fmActivateAssistantRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmActivateAssistantRequest** | **FmActivateAssistantRequest**|  | |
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

# **adminInstitutionArchiveDepartment**
> InstitutionListDepartmentsByFaculty200ResponseInner adminInstitutionArchiveDepartment(fmActivateAssistantRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)
let fmActivateAssistantRequest: FmActivateAssistantRequest; //

const { status, data } = await apiInstance.adminInstitutionArchiveDepartment(
    id,
    fmActivateAssistantRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fmActivateAssistantRequest** | **FmActivateAssistantRequest**|  | |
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

# **adminInstitutionCreateChair**
> InstitutionListChairsByDepartment200ResponseInner adminInstitutionCreateChair(adminInstitutionCreateChairRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionCreateChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let adminInstitutionCreateChairRequest: AdminInstitutionCreateChairRequest; //

const { status, data } = await apiInstance.adminInstitutionCreateChair(
    adminInstitutionCreateChairRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionCreateChairRequest** | **AdminInstitutionCreateChairRequest**|  | |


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

# **adminInstitutionCreateDepartment**
> InstitutionListDepartmentsByFaculty200ResponseInner adminInstitutionCreateDepartment(adminInstitutionCreateDepartmentRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionCreateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let adminInstitutionCreateDepartmentRequest: AdminInstitutionCreateDepartmentRequest; //

const { status, data } = await apiInstance.adminInstitutionCreateDepartment(
    adminInstitutionCreateDepartmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionCreateDepartmentRequest** | **AdminInstitutionCreateDepartmentRequest**|  | |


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

# **adminInstitutionCreateFaculty**
> InstitutionListFacultiesByUniversity200ResponseInner adminInstitutionCreateFaculty(adminInstitutionCreateFacultyRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionCreateFacultyRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let adminInstitutionCreateFacultyRequest: AdminInstitutionCreateFacultyRequest; //

const { status, data } = await apiInstance.adminInstitutionCreateFaculty(
    adminInstitutionCreateFacultyRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionCreateFacultyRequest** | **AdminInstitutionCreateFacultyRequest**|  | |


### Return type

**InstitutionListFacultiesByUniversity200ResponseInner**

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

# **adminInstitutionCreateUniversity**
> InstitutionListUniversities200ResponseInner adminInstitutionCreateUniversity(adminInstitutionCreateUniversityRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionCreateUniversityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let adminInstitutionCreateUniversityRequest: AdminInstitutionCreateUniversityRequest; //

const { status, data } = await apiInstance.adminInstitutionCreateUniversity(
    adminInstitutionCreateUniversityRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionCreateUniversityRequest** | **AdminInstitutionCreateUniversityRequest**|  | |


### Return type

**InstitutionListUniversities200ResponseInner**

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

# **adminInstitutionDeleteChair**
> DraftDelete200Response adminInstitutionDeleteChair()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminInstitutionDeleteChair(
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

# **adminInstitutionDeleteDepartment**
> DraftDelete200Response adminInstitutionDeleteDepartment()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminInstitutionDeleteDepartment(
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

# **adminInstitutionDeleteFaculty**
> DraftDelete200Response adminInstitutionDeleteFaculty()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminInstitutionDeleteFaculty(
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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **adminInstitutionDeleteUniversity**
> DraftDelete200Response adminInstitutionDeleteUniversity()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminInstitutionDeleteUniversity(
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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **adminInstitutionListChairsByDepartment**
> Array<InstitutionListChairsByDepartment200ResponseInner> adminInstitutionListChairsByDepartment()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let deptId: number; // (default to undefined)

const { status, data } = await apiInstance.adminInstitutionListChairsByDepartment(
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

# **adminInstitutionListDepartmentsByFaculty**
> Array<InstitutionListDepartmentsByFaculty200ResponseInner> adminInstitutionListDepartmentsByFaculty()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let facId: number; // (default to undefined)

const { status, data } = await apiInstance.adminInstitutionListDepartmentsByFaculty(
    facId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facId** | [**number**] |  | defaults to undefined|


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

# **adminInstitutionUpdateChair**
> InstitutionListChairsByDepartment200ResponseInner adminInstitutionUpdateChair(adminInstitutionUpdateChairRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionUpdateChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)
let adminInstitutionUpdateChairRequest: AdminInstitutionUpdateChairRequest; //

const { status, data } = await apiInstance.adminInstitutionUpdateChair(
    id,
    adminInstitutionUpdateChairRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionUpdateChairRequest** | **AdminInstitutionUpdateChairRequest**|  | |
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

# **adminInstitutionUpdateDepartment**
> InstitutionListDepartmentsByFaculty200ResponseInner adminInstitutionUpdateDepartment(adminInstitutionUpdateDepartmentRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionUpdateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)
let adminInstitutionUpdateDepartmentRequest: AdminInstitutionUpdateDepartmentRequest; //

const { status, data } = await apiInstance.adminInstitutionUpdateDepartment(
    id,
    adminInstitutionUpdateDepartmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionUpdateDepartmentRequest** | **AdminInstitutionUpdateDepartmentRequest**|  | |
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

# **adminInstitutionUpdateFaculty**
> InstitutionListFacultiesByUniversity200ResponseInner adminInstitutionUpdateFaculty(adminInstitutionUpdateFacultyRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionUpdateFacultyRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)
let adminInstitutionUpdateFacultyRequest: AdminInstitutionUpdateFacultyRequest; //

const { status, data } = await apiInstance.adminInstitutionUpdateFaculty(
    id,
    adminInstitutionUpdateFacultyRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionUpdateFacultyRequest** | **AdminInstitutionUpdateFacultyRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListFacultiesByUniversity200ResponseInner**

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

# **adminInstitutionUpdateUniversity**
> InstitutionListUniversities200ResponseInner adminInstitutionUpdateUniversity(adminInstitutionUpdateUniversityRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    AdminInstitutionUpdateUniversityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let id: number; // (default to undefined)
let adminInstitutionUpdateUniversityRequest: AdminInstitutionUpdateUniversityRequest; //

const { status, data } = await apiInstance.adminInstitutionUpdateUniversity(
    id,
    adminInstitutionUpdateUniversityRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminInstitutionUpdateUniversityRequest** | **AdminInstitutionUpdateUniversityRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListUniversities200ResponseInner**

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

# **departmentQuotaGet**
> DepartmentQuotaGet200Response departmentQuotaGet()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let departmentId: number; // (default to undefined)

const { status, data } = await apiInstance.departmentQuotaGet(
    departmentId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **departmentId** | [**number**] |  | defaults to undefined|


### Return type

**DepartmentQuotaGet200Response**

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

# **departmentQuotaUpsert**
> DepartmentQuotaGet200Response departmentQuotaUpsert(departmentQuotaUpsertRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    DepartmentQuotaUpsertRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let departmentId: number; // (default to undefined)
let departmentQuotaUpsertRequest: DepartmentQuotaUpsertRequest; //

const { status, data } = await apiInstance.departmentQuotaUpsert(
    departmentId,
    departmentQuotaUpsertRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **departmentQuotaUpsertRequest** | **DepartmentQuotaUpsertRequest**|  | |
| **departmentId** | [**number**] |  | defaults to undefined|


### Return type

**DepartmentQuotaGet200Response**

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

# **departmentUsageList**
> Array<DepartmentUsageList200ResponseInner> departmentUsageList()


### Example

```typescript
import {
    AdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let facultyId: number; // (default to undefined)

const { status, data } = await apiInstance.departmentUsageList(
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facultyId** | [**number**] |  | defaults to undefined|


### Return type

**Array<DepartmentUsageList200ResponseInner>**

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

# **studentImportCommit**
> StudentImportCommit200Response studentImportCommit(studentImportPreviewRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    StudentImportPreviewRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let studentImportPreviewRequest: StudentImportPreviewRequest; //

const { status, data } = await apiInstance.studentImportCommit(
    studentImportPreviewRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **studentImportPreviewRequest** | **StudentImportPreviewRequest**|  | |


### Return type

**StudentImportCommit200Response**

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

# **studentImportPreview**
> StudentImportPreview200Response studentImportPreview(studentImportPreviewRequest)


### Example

```typescript
import {
    AdminApi,
    Configuration,
    StudentImportPreviewRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminApi(configuration);

let studentImportPreviewRequest: StudentImportPreviewRequest; //

const { status, data } = await apiInstance.studentImportPreview(
    studentImportPreviewRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **studentImportPreviewRequest** | **StudentImportPreviewRequest**|  | |


### Return type

**StudentImportPreview200Response**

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

