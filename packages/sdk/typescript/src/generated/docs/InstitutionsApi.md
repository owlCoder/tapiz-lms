# InstitutionsApi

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
|[**institutionListChairsByDepartment**](#institutionlistchairsbydepartment) | **GET** /institutions/departments/{deptId}/chairs | |
|[**institutionListDepartmentsByFaculty**](#institutionlistdepartmentsbyfaculty) | **GET** /institutions/faculties/{facId}/departments | |
|[**institutionListFacultiesByUniversity**](#institutionlistfacultiesbyuniversity) | **GET** /institutions/universities/{univId}/faculties | |
|[**institutionListStudyProgramsByFaculty**](#institutionliststudyprogramsbyfaculty) | **GET** /institutions/faculties/{facId}/study-programs | |
|[**institutionListUniversities**](#institutionlistuniversities) | **GET** /institutions/universities | |

# **adminInstitutionArchiveChair**
> InstitutionListChairsByDepartment200ResponseInner adminInstitutionArchiveChair(fmActivateAssistantRequest)


### Example

```typescript
import {
    InstitutionsApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    FmActivateAssistantRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionCreateChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionCreateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionCreateFacultyRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionCreateUniversityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionUpdateChairRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionUpdateDepartmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionUpdateFacultyRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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
    InstitutionsApi,
    Configuration,
    AdminInstitutionUpdateUniversityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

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

# **institutionListChairsByDepartment**
> Array<InstitutionListChairsByDepartment200ResponseInner> institutionListChairsByDepartment()


### Example

```typescript
import {
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

let deptId: number; // (default to undefined)

const { status, data } = await apiInstance.institutionListChairsByDepartment(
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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **institutionListDepartmentsByFaculty**
> Array<InstitutionListDepartmentsByFaculty200ResponseInner> institutionListDepartmentsByFaculty()


### Example

```typescript
import {
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

let facId: number; // (default to undefined)

const { status, data } = await apiInstance.institutionListDepartmentsByFaculty(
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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **institutionListFacultiesByUniversity**
> Array<InstitutionListFacultiesByUniversity200ResponseInner> institutionListFacultiesByUniversity()


### Example

```typescript
import {
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

let univId: number; // (default to undefined)

const { status, data } = await apiInstance.institutionListFacultiesByUniversity(
    univId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **univId** | [**number**] |  | defaults to undefined|


### Return type

**Array<InstitutionListFacultiesByUniversity200ResponseInner>**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **institutionListStudyProgramsByFaculty**
> Array<InstitutionListStudyProgramsByFaculty200ResponseInner> institutionListStudyProgramsByFaculty()


### Example

```typescript
import {
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

let facId: number; // (default to undefined)

const { status, data } = await apiInstance.institutionListStudyProgramsByFaculty(
    facId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facId** | [**number**] |  | defaults to undefined|


### Return type

**Array<InstitutionListStudyProgramsByFaculty200ResponseInner>**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **institutionListUniversities**
> Array<InstitutionListUniversities200ResponseInner> institutionListUniversities()


### Example

```typescript
import {
    InstitutionsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new InstitutionsApi(configuration);

const { status, data } = await apiInstance.institutionListUniversities();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<InstitutionListUniversities200ResponseInner>**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

