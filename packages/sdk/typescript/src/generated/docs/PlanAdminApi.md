# PlanAdminApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**planAdminCreate**](#planadmincreate) | **POST** /admin/plans | |
|[**planAdminGet**](#planadminget) | **GET** /admin/plans/{id} | |
|[**planAdminList**](#planadminlist) | **GET** /admin/plans | |
|[**planAdminUpdate**](#planadminupdate) | **PUT** /admin/plans/{id} | |

# **planAdminCreate**
> PlanAdminList200ResponseInner planAdminCreate(planAdminCreateRequest)


### Example

```typescript
import {
    PlanAdminApi,
    Configuration,
    PlanAdminCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new PlanAdminApi(configuration);

let planAdminCreateRequest: PlanAdminCreateRequest; //

const { status, data } = await apiInstance.planAdminCreate(
    planAdminCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **planAdminCreateRequest** | **PlanAdminCreateRequest**|  | |


### Return type

**PlanAdminList200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **planAdminGet**
> PlanAdminList200ResponseInner planAdminGet()


### Example

```typescript
import {
    PlanAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new PlanAdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.planAdminGet(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**PlanAdminList200ResponseInner**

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
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **planAdminList**
> Array<PlanAdminList200ResponseInner> planAdminList()


### Example

```typescript
import {
    PlanAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new PlanAdminApi(configuration);

const { status, data } = await apiInstance.planAdminList();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<PlanAdminList200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **planAdminUpdate**
> PlanAdminList200ResponseInner planAdminUpdate(planAdminUpdateRequest)


### Example

```typescript
import {
    PlanAdminApi,
    Configuration,
    PlanAdminUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new PlanAdminApi(configuration);

let id: number; // (default to undefined)
let planAdminUpdateRequest: PlanAdminUpdateRequest; //

const { status, data } = await apiInstance.planAdminUpdate(
    id,
    planAdminUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **planAdminUpdateRequest** | **PlanAdminUpdateRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**PlanAdminList200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

