# AdminUserApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**adminUserActivateAssistant**](#adminuseractivateassistant) | **PATCH** /admin/assistants/{id}/activate | |
|[**adminUserActivateManager**](#adminuseractivatemanager) | **PATCH** /admin/faculty-managers/{id}/activate | |
|[**adminUserActivateStudent**](#adminuseractivatestudent) | **PATCH** /admin/students/{id}/activate | |
|[**adminUserCreateManager**](#adminusercreatemanager) | **POST** /admin/faculty-managers | |
|[**adminUserCreateUniversity**](#adminusercreateuniversity) | **POST** /admin/universities | |
|[**adminUserDeleteFacultyLogo**](#adminuserdeletefacultylogo) | **DELETE** /admin/faculties/{id}/logo | |
|[**adminUserDeleteManager**](#adminuserdeletemanager) | **DELETE** /admin/faculty-managers/{id} | |
|[**adminUserDeleteUniversity**](#adminuserdeleteuniversity) | **DELETE** /admin/universities/{id} | |
|[**adminUserGetAssistant**](#adminusergetassistant) | **GET** /admin/assistants/{id} | |
|[**adminUserGetManagersByFaculty**](#adminusergetmanagersbyfaculty) | **GET** /admin/faculties/{facId}/managers | |
|[**adminUserGetUniversity**](#adminusergetuniversity) | **GET** /admin/universities/{id} | |
|[**adminUserListAssistants**](#adminuserlistassistants) | **GET** /admin/assistants | |
|[**adminUserListFaculties**](#adminuserlistfaculties) | **GET** /admin/faculties | |
|[**adminUserListManagers**](#adminuserlistmanagers) | **GET** /admin/faculty-managers | |
|[**adminUserListStudents**](#adminuserliststudents) | **GET** /admin/students | |
|[**adminUserListUniversities**](#adminuserlistuniversities) | **GET** /admin/universities | |
|[**adminUserResetManagerPassword**](#adminuserresetmanagerpassword) | **POST** /admin/faculty-managers/{id}/reset-password | |
|[**adminUserUpdateAssistantInstitution**](#adminuserupdateassistantinstitution) | **PATCH** /admin/assistants/{id}/institution | |
|[**adminUserUpdateManager**](#adminuserupdatemanager) | **PATCH** /admin/faculty-managers/{id} | |
|[**adminUserUpdateStudentFaculty**](#adminuserupdatestudentfaculty) | **PATCH** /admin/students/{id}/faculty | |
|[**adminUserUpdateUniversity**](#adminuserupdateuniversity) | **PATCH** /admin/universities/{id} | |
|[**adminUserUploadFacultyLogo**](#adminuseruploadfacultylogo) | **POST** /admin/faculties/{id}/logo | |

# **adminUserActivateAssistant**
> DraftDelete200Response adminUserActivateAssistant(fmActivateAssistantRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let fmActivateAssistantRequest: FmActivateAssistantRequest; //

const { status, data } = await apiInstance.adminUserActivateAssistant(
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

# **adminUserActivateManager**
> DraftDelete200Response adminUserActivateManager(fmActivateAssistantRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let fmActivateAssistantRequest: FmActivateAssistantRequest; //

const { status, data } = await apiInstance.adminUserActivateManager(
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

# **adminUserActivateStudent**
> DraftDelete200Response adminUserActivateStudent(fmActivateAssistantRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let fmActivateAssistantRequest: FmActivateAssistantRequest; //

const { status, data } = await apiInstance.adminUserActivateStudent(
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

# **adminUserCreateManager**
> FmGetProfile200Response adminUserCreateManager(adminUserCreateManagerRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AdminUserCreateManagerRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let adminUserCreateManagerRequest: AdminUserCreateManagerRequest; //

const { status, data } = await apiInstance.adminUserCreateManager(
    adminUserCreateManagerRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminUserCreateManagerRequest** | **AdminUserCreateManagerRequest**|  | |


### Return type

**FmGetProfile200Response**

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

# **adminUserCreateUniversity**
> InstitutionListUniversities200ResponseInner adminUserCreateUniversity(adminUserCreateUniversityRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AdminUserCreateUniversityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let adminUserCreateUniversityRequest: AdminUserCreateUniversityRequest; //

const { status, data } = await apiInstance.adminUserCreateUniversity(
    adminUserCreateUniversityRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminUserCreateUniversityRequest** | **AdminUserCreateUniversityRequest**|  | |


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

# **adminUserDeleteFacultyLogo**
> InstitutionListFacultiesByUniversity200ResponseInner adminUserDeleteFacultyLogo()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserDeleteFacultyLogo(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**InstitutionListFacultiesByUniversity200ResponseInner**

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

# **adminUserDeleteManager**
> DraftDelete200Response adminUserDeleteManager()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserDeleteManager(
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

# **adminUserDeleteUniversity**
> DraftDelete200Response adminUserDeleteUniversity()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserDeleteUniversity(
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

# **adminUserGetAssistant**
> FmCreateAssistant201Response adminUserGetAssistant()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserGetAssistant(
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

# **adminUserGetManagersByFaculty**
> Array<FmGetProfile200Response> adminUserGetManagersByFaculty()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let facId: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserGetManagersByFaculty(
    facId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facId** | [**number**] |  | defaults to undefined|


### Return type

**Array<FmGetProfile200Response>**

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

# **adminUserGetUniversity**
> AdminUserGetUniversity200Response adminUserGetUniversity()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserGetUniversity(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AdminUserGetUniversity200Response**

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

# **adminUserListAssistants**
> AdminUserListAssistants200Response adminUserListAssistants()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 10)
let search: string; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.adminUserListAssistants(
    page,
    limit,
    search,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 10|
| **search** | [**string**] |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**AdminUserListAssistants200Response**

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

# **adminUserListFaculties**
> Array<InstitutionListFacultiesByUniversity200ResponseInner> adminUserListFaculties()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let universityId: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserListFaculties(
    universityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **universityId** | [**number**] |  | defaults to undefined|


### Return type

**Array<InstitutionListFacultiesByUniversity200ResponseInner>**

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

# **adminUserListManagers**
> Array<FmGetProfile200Response> adminUserListManagers()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

const { status, data } = await apiInstance.adminUserListManagers();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FmGetProfile200Response>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **adminUserListStudents**
> AdminUserListStudents200Response adminUserListStudents()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 10)
let search: string; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let smer: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.adminUserListStudents(
    page,
    limit,
    search,
    universityId,
    facultyId,
    smer
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 10|
| **search** | [**string**] |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **smer** | [**string**] |  | (optional) defaults to undefined|


### Return type

**AdminUserListStudents200Response**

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

# **adminUserListUniversities**
> Array<InstitutionListUniversities200ResponseInner> adminUserListUniversities()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

const { status, data } = await apiInstance.adminUserListUniversities();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<InstitutionListUniversities200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **adminUserResetManagerPassword**
> AdminUserResetManagerPassword200Response adminUserResetManagerPassword()


### Example

```typescript
import {
    AdminUserApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.adminUserResetManagerPassword(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AdminUserResetManagerPassword200Response**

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

# **adminUserUpdateAssistantInstitution**
> DraftDelete200Response adminUserUpdateAssistantInstitution(assistantUpdateMyInstitutionRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AssistantUpdateMyInstitutionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let assistantUpdateMyInstitutionRequest: AssistantUpdateMyInstitutionRequest; //

const { status, data } = await apiInstance.adminUserUpdateAssistantInstitution(
    id,
    assistantUpdateMyInstitutionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **assistantUpdateMyInstitutionRequest** | **AssistantUpdateMyInstitutionRequest**|  | |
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

# **adminUserUpdateManager**
> DraftDelete200Response adminUserUpdateManager(adminUserUpdateManagerRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AdminUserUpdateManagerRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let adminUserUpdateManagerRequest: AdminUserUpdateManagerRequest; //

const { status, data } = await apiInstance.adminUserUpdateManager(
    id,
    adminUserUpdateManagerRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminUserUpdateManagerRequest** | **AdminUserUpdateManagerRequest**|  | |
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

# **adminUserUpdateStudentFaculty**
> DraftDelete200Response adminUserUpdateStudentFaculty(adminUserUpdateStudentFacultyRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AdminUserUpdateStudentFacultyRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let adminUserUpdateStudentFacultyRequest: AdminUserUpdateStudentFacultyRequest; //

const { status, data } = await apiInstance.adminUserUpdateStudentFaculty(
    id,
    adminUserUpdateStudentFacultyRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminUserUpdateStudentFacultyRequest** | **AdminUserUpdateStudentFacultyRequest**|  | |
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

# **adminUserUpdateUniversity**
> InstitutionListUniversities200ResponseInner adminUserUpdateUniversity(adminUserUpdateUniversityRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AdminUserUpdateUniversityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let adminUserUpdateUniversityRequest: AdminUserUpdateUniversityRequest; //

const { status, data } = await apiInstance.adminUserUpdateUniversity(
    id,
    adminUserUpdateUniversityRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminUserUpdateUniversityRequest** | **AdminUserUpdateUniversityRequest**|  | |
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

# **adminUserUploadFacultyLogo**
> InstitutionListFacultiesByUniversity200ResponseInner adminUserUploadFacultyLogo(adminUserUploadFacultyLogoRequest)


### Example

```typescript
import {
    AdminUserApi,
    Configuration,
    AdminUserUploadFacultyLogoRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AdminUserApi(configuration);

let id: number; // (default to undefined)
let adminUserUploadFacultyLogoRequest: AdminUserUploadFacultyLogoRequest; //

const { status, data } = await apiInstance.adminUserUploadFacultyLogo(
    id,
    adminUserUploadFacultyLogoRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **adminUserUploadFacultyLogoRequest** | **AdminUserUploadFacultyLogoRequest**|  | |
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

