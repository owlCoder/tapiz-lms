# InstitutionsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**institutionListChairsByDepartment**](#institutionlistchairsbydepartment) | **GET** /institutions/departments/{deptId}/chairs | |
|[**institutionListDepartmentsByFaculty**](#institutionlistdepartmentsbyfaculty) | **GET** /institutions/faculties/{facId}/departments | |
|[**institutionListFacultiesByUniversity**](#institutionlistfacultiesbyuniversity) | **GET** /institutions/universities/{univId}/faculties | |
|[**institutionListStudyProgramsByFaculty**](#institutionliststudyprogramsbyfaculty) | **GET** /institutions/faculties/{facId}/study-programs | |
|[**institutionListUniversities**](#institutionlistuniversities) | **GET** /institutions/universities | |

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
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |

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
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |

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
|**200** | Success |  -  |
|**400** | Error |  -  |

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
|**200** | Success |  -  |
|**400** | Error |  -  |
|**500** | Error |  -  |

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
|**200** | Success |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

