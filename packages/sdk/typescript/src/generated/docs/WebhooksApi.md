# WebhooksApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**webhookDeliveryList**](#webhookdeliverylist) | **GET** /webhooks/endpoints/{id}/deliveries | |
|[**webhookDeliveryRetry**](#webhookdeliveryretry) | **POST** /webhooks/deliveries/{id}/retry | |
|[**webhookEndpointCreate**](#webhookendpointcreate) | **POST** /webhooks/endpoints | |
|[**webhookEndpointDelete**](#webhookendpointdelete) | **DELETE** /webhooks/endpoints/{id} | |
|[**webhookEndpointGet**](#webhookendpointget) | **GET** /webhooks/endpoints/{id} | |
|[**webhookEndpointList**](#webhookendpointlist) | **GET** /webhooks/endpoints | |
|[**webhookEndpointPatch**](#webhookendpointpatch) | **PATCH** /webhooks/endpoints/{id} | |
|[**webhookRotateSecret**](#webhookrotatesecret) | **POST** /webhooks/endpoints/{id}/rotate-secret | |
|[**webhookSubscriptionsPut**](#webhooksubscriptionsput) | **PUT** /webhooks/endpoints/{id}/subscriptions | |
|[**webhookTest**](#webhooktest) | **POST** /webhooks/endpoints/{id}/test | |

# **webhookDeliveryList**
> WebhookDeliveryList200Response webhookDeliveryList()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 25)

const { status, data } = await apiInstance.webhookDeliveryList(
    id,
    universityId,
    facultyId,
    page,
    limit
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 25|


### Return type

**WebhookDeliveryList200Response**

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

# **webhookDeliveryRetry**
> WebhookDeliveryList200ResponseDataInner webhookDeliveryRetry()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookDeliveryRetry(
    id,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookDeliveryList200ResponseDataInner**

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

# **webhookEndpointCreate**
> WebhookEndpointCreate201Response webhookEndpointCreate(webhookEndpointCreateRequest)


### Example

```typescript
import {
    WebhooksApi,
    Configuration,
    WebhookEndpointCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let webhookEndpointCreateRequest: WebhookEndpointCreateRequest; //
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookEndpointCreate(
    webhookEndpointCreateRequest,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **webhookEndpointCreateRequest** | **WebhookEndpointCreateRequest**|  | |
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookEndpointCreate201Response**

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
|**503** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhookEndpointDelete**
> webhookEndpointDelete()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookEndpointDelete(
    id,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

void (empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | No content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhookEndpointGet**
> WebhookEndpointList200ResponseInner webhookEndpointGet()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookEndpointGet(
    id,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookEndpointList200ResponseInner**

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

# **webhookEndpointList**
> Array<WebhookEndpointList200ResponseInner> webhookEndpointList()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookEndpointList(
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

**Array<WebhookEndpointList200ResponseInner>**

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

# **webhookEndpointPatch**
> WebhookEndpointList200ResponseInner webhookEndpointPatch(webhookEndpointPatchRequest)


### Example

```typescript
import {
    WebhooksApi,
    Configuration,
    WebhookEndpointPatchRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let webhookEndpointPatchRequest: WebhookEndpointPatchRequest; //
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookEndpointPatch(
    id,
    webhookEndpointPatchRequest,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **webhookEndpointPatchRequest** | **WebhookEndpointPatchRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookEndpointList200ResponseInner**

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

# **webhookRotateSecret**
> WebhookEndpointCreate201Response webhookRotateSecret()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookRotateSecret(
    id,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookEndpointCreate201Response**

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
|**503** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webhookSubscriptionsPut**
> WebhookEndpointList200ResponseInner webhookSubscriptionsPut(webhookSubscriptionsPutRequest)


### Example

```typescript
import {
    WebhooksApi,
    Configuration,
    WebhookSubscriptionsPutRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let webhookSubscriptionsPutRequest: WebhookSubscriptionsPutRequest; //
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookSubscriptionsPut(
    id,
    webhookSubscriptionsPutRequest,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **webhookSubscriptionsPutRequest** | **WebhookSubscriptionsPutRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookEndpointList200ResponseInner**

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

# **webhookTest**
> WebhookTest200Response webhookTest()


### Example

```typescript
import {
    WebhooksApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new WebhooksApi(configuration);

let id: number; // (default to undefined)
let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.webhookTest(
    id,
    universityId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**WebhookTest200Response**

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

