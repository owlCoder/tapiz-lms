# ApiUsageApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**apiUsageAlertAcknowledge**](#apiusagealertacknowledge) | **POST** /api-usage/alerts/{id}/acknowledge | |
|[**apiUsageAlerts**](#apiusagealerts) | **GET** /api-usage/alerts | |
|[**apiUsageApiKeyDetails**](#apiusageapikeydetails) | **GET** /api-usage/api-keys/{id} | |
|[**apiUsageQuotaUpdate**](#apiusagequotaupdate) | **PUT** /api-usage/api-keys/{id}/quota | |
|[**apiUsageSeries**](#apiusageseries) | **GET** /api-usage/series | |
|[**apiUsageSummary**](#apiusagesummary) | **GET** /api-usage/summary | |

# **apiUsageAlertAcknowledge**
> ApiUsageAlerts200ResponseInner apiUsageAlertAcknowledge()


### Example

```typescript
import {
    ApiUsageApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiUsageApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.apiUsageAlertAcknowledge(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ApiUsageAlerts200ResponseInner**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **apiUsageAlerts**
> Array<ApiUsageAlerts200ResponseInner> apiUsageAlerts()


### Example

```typescript
import {
    ApiUsageApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiUsageApi(configuration);

let apiKeyId: number; // (optional) (default to undefined)
let includeAcknowledged: boolean; // (optional) (default to false)

const { status, data } = await apiInstance.apiUsageAlerts(
    apiKeyId,
    includeAcknowledged
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **apiKeyId** | [**number**] |  | (optional) defaults to undefined|
| **includeAcknowledged** | [**boolean**] |  | (optional) defaults to false|


### Return type

**Array<ApiUsageAlerts200ResponseInner>**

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

# **apiUsageApiKeyDetails**
> ApiUsageSummary200Response apiUsageApiKeyDetails()


### Example

```typescript
import {
    ApiUsageApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiUsageApi(configuration);

let id: number; // (default to undefined)
let from: string; // (optional) (default to undefined)
let to: string; // (optional) (default to undefined)
let apiKeyId: number; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let operationId: string; // (optional) (default to undefined)
let statusClass: '2xx' | '3xx' | '4xx' | '5xx'; // (optional) (default to undefined)

const { status, data } = await apiInstance.apiUsageApiKeyDetails(
    id,
    from,
    to,
    apiKeyId,
    universityId,
    facultyId,
    operationId,
    statusClass
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **from** | [**string**] |  | (optional) defaults to undefined|
| **to** | [**string**] |  | (optional) defaults to undefined|
| **apiKeyId** | [**number**] |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **operationId** | [**string**] |  | (optional) defaults to undefined|
| **statusClass** | [**&#39;2xx&#39; | &#39;3xx&#39; | &#39;4xx&#39; | &#39;5xx&#39;**]**Array<&#39;2xx&#39; &#124; &#39;3xx&#39; &#124; &#39;4xx&#39; &#124; &#39;5xx&#39;>** |  | (optional) defaults to undefined|


### Return type

**ApiUsageSummary200Response**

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

# **apiUsageQuotaUpdate**
> ApiUsageQuotaUpdate200Response apiUsageQuotaUpdate(apiUsageQuotaUpdateRequest)


### Example

```typescript
import {
    ApiUsageApi,
    Configuration,
    ApiUsageQuotaUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiUsageApi(configuration);

let id: number; // (default to undefined)
let apiUsageQuotaUpdateRequest: ApiUsageQuotaUpdateRequest; //

const { status, data } = await apiInstance.apiUsageQuotaUpdate(
    id,
    apiUsageQuotaUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **apiUsageQuotaUpdateRequest** | **ApiUsageQuotaUpdateRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ApiUsageQuotaUpdate200Response**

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

# **apiUsageSeries**
> Array<ApiUsageSeries200ResponseInner> apiUsageSeries()


### Example

```typescript
import {
    ApiUsageApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiUsageApi(configuration);

let from: string; // (optional) (default to undefined)
let to: string; // (optional) (default to undefined)
let apiKeyId: number; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let operationId: string; // (optional) (default to undefined)
let statusClass: '2xx' | '3xx' | '4xx' | '5xx'; // (optional) (default to undefined)

const { status, data } = await apiInstance.apiUsageSeries(
    from,
    to,
    apiKeyId,
    universityId,
    facultyId,
    operationId,
    statusClass
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **from** | [**string**] |  | (optional) defaults to undefined|
| **to** | [**string**] |  | (optional) defaults to undefined|
| **apiKeyId** | [**number**] |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **operationId** | [**string**] |  | (optional) defaults to undefined|
| **statusClass** | [**&#39;2xx&#39; | &#39;3xx&#39; | &#39;4xx&#39; | &#39;5xx&#39;**]**Array<&#39;2xx&#39; &#124; &#39;3xx&#39; &#124; &#39;4xx&#39; &#124; &#39;5xx&#39;>** |  | (optional) defaults to undefined|


### Return type

**Array<ApiUsageSeries200ResponseInner>**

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

# **apiUsageSummary**
> ApiUsageSummary200Response apiUsageSummary()


### Example

```typescript
import {
    ApiUsageApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ApiUsageApi(configuration);

let from: string; // (optional) (default to undefined)
let to: string; // (optional) (default to undefined)
let apiKeyId: number; // (optional) (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let operationId: string; // (optional) (default to undefined)
let statusClass: '2xx' | '3xx' | '4xx' | '5xx'; // (optional) (default to undefined)

const { status, data } = await apiInstance.apiUsageSummary(
    from,
    to,
    apiKeyId,
    universityId,
    facultyId,
    operationId,
    statusClass
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **from** | [**string**] |  | (optional) defaults to undefined|
| **to** | [**string**] |  | (optional) defaults to undefined|
| **apiKeyId** | [**number**] |  | (optional) defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **operationId** | [**string**] |  | (optional) defaults to undefined|
| **statusClass** | [**&#39;2xx&#39; | &#39;3xx&#39; | &#39;4xx&#39; | &#39;5xx&#39;**]**Array<&#39;2xx&#39; &#124; &#39;3xx&#39; &#124; &#39;4xx&#39; &#124; &#39;5xx&#39;>** |  | (optional) defaults to undefined|


### Return type

**ApiUsageSummary200Response**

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

