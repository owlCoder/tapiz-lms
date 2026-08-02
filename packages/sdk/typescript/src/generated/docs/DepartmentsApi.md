# DepartmentsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**departmentQuotaGet**](#departmentquotaget) | **GET** /admin/departments/{departmentId}/quota | |
|[**departmentQuotaUpsert**](#departmentquotaupsert) | **PUT** /admin/departments/{departmentId}/quota | |
|[**departmentUsageList**](#departmentusagelist) | **GET** /admin/faculties/{facultyId}/department-usage | |

# **departmentQuotaGet**
> DepartmentQuotaGet200Response departmentQuotaGet()


### Example

```typescript
import {
    DepartmentsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new DepartmentsApi(configuration);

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
    DepartmentsApi,
    Configuration,
    DepartmentQuotaUpsertRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new DepartmentsApi(configuration);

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
    DepartmentsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new DepartmentsApi(configuration);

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

