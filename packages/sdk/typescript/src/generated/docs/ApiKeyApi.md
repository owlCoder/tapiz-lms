# ApiKeyApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**apiKeyCreate**](#apikeycreate) | **POST** /api-keys | |
|[**apiKeyList**](#apikeylist) | **GET** /api-keys | |
|[**apiKeyRevoke**](#apikeyrevoke) | **PATCH** /api-keys/{id}/revoke | |

# **apiKeyCreate**
> ApiKeyCreate201Response apiKeyCreate(apiKeyCreateRequest)


### Example

```typescript
import {
    ApiKeyApi,
    Configuration,
    ApiKeyCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiKeyApi(configuration);

let apiKeyCreateRequest: ApiKeyCreateRequest; //

const { status, data } = await apiInstance.apiKeyCreate(
    apiKeyCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **apiKeyCreateRequest** | **ApiKeyCreateRequest**|  | |


### Return type

**ApiKeyCreate201Response**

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

# **apiKeyList**
> Array<ApiKeyList200ResponseInner> apiKeyList()


### Example

```typescript
import {
    ApiKeyApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiKeyApi(configuration);

let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.apiKeyList(
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**Array<ApiKeyList200ResponseInner>**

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

# **apiKeyRevoke**
> ApiKeyList200ResponseInner apiKeyRevoke()


### Example

```typescript
import {
    ApiKeyApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiKeyApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.apiKeyRevoke(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ApiKeyList200ResponseInner**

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
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

