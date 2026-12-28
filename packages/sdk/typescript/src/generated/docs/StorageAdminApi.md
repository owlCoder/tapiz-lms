# StorageAdminApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**storageAdminAudit**](#storageadminaudit) | **GET** /storage-admin/audit | |
|[**storageAdminDeleteFileTypes**](#storageadmindeletefiletypes) | **DELETE** /storage-admin/file-types | |
|[**storageAdminDeleteQuota**](#storageadmindeletequota) | **DELETE** /storage-admin/quotas | |
|[**storageAdminListFileTypes**](#storageadminlistfiletypes) | **GET** /storage-admin/file-types | |
|[**storageAdminListQuotas**](#storageadminlistquotas) | **GET** /storage-admin/quotas | |
|[**storageAdminSetFileTypes**](#storageadminsetfiletypes) | **PUT** /storage-admin/file-types | |
|[**storageAdminSetLimits**](#storageadminsetlimits) | **PUT** /storage-admin/limits | |
|[**storageAdminSetQuota**](#storageadminsetquota) | **PUT** /storage-admin/quotas | |
|[**storageAdminStatistics**](#storageadminstatistics) | **GET** /storage-admin/statistics | |
|[**storageAdminUsage**](#storageadminusage) | **GET** /storage-admin/usage | |

# **storageAdminAudit**
> StorageAdminAudit200Response storageAdminAudit()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let scope: string; // (optional) (default to undefined)
let actor: string; // (optional) (default to undefined)
let action: string; // (optional) (default to undefined)
let from: string; // (optional) (default to undefined)
let to: string; // (optional) (default to undefined)
let cursor: string; // (optional) (default to undefined)
let limit: number; // (optional) (default to 100)

const { status, data } = await apiInstance.storageAdminAudit(
    scope,
    actor,
    action,
    from,
    to,
    cursor,
    limit
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **scope** | [**string**] |  | (optional) defaults to undefined|
| **actor** | [**string**] |  | (optional) defaults to undefined|
| **action** | [**string**] |  | (optional) defaults to undefined|
| **from** | [**string**] |  | (optional) defaults to undefined|
| **to** | [**string**] |  | (optional) defaults to undefined|
| **cursor** | [**string**] |  | (optional) defaults to undefined|
| **limit** | [**number**] |  | (optional) defaults to 100|


### Return type

**StorageAdminAudit200Response**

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

# **storageAdminDeleteFileTypes**
> StorageAdminDeleteQuota200Response storageAdminDeleteFileTypes()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let scope: string; // (default to undefined)

const { status, data } = await apiInstance.storageAdminDeleteFileTypes(
    scope
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **scope** | [**string**] |  | defaults to undefined|


### Return type

**StorageAdminDeleteQuota200Response**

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

# **storageAdminDeleteQuota**
> StorageAdminDeleteQuota200Response storageAdminDeleteQuota()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let scope: string; // (default to undefined)

const { status, data } = await apiInstance.storageAdminDeleteQuota(
    scope
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **scope** | [**string**] |  | defaults to undefined|


### Return type

**StorageAdminDeleteQuota200Response**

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

# **storageAdminListFileTypes**
> Array<StorageAdminListFileTypes200ResponseInner> storageAdminListFileTypes()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

const { status, data } = await apiInstance.storageAdminListFileTypes();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<StorageAdminListFileTypes200ResponseInner>**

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

# **storageAdminListQuotas**
> Array<StorageAdminListQuotas200ResponseInner> storageAdminListQuotas()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let scopePrefix: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.storageAdminListQuotas(
    scopePrefix
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **scopePrefix** | [**string**] |  | (optional) defaults to undefined|


### Return type

**Array<StorageAdminListQuotas200ResponseInner>**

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

# **storageAdminSetFileTypes**
> StorageAdminListFileTypes200ResponseInner storageAdminSetFileTypes(storageAdminSetFileTypesRequest)


### Example

```typescript
import {
    StorageAdminApi,
    Configuration,
    StorageAdminSetFileTypesRequest
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let storageAdminSetFileTypesRequest: StorageAdminSetFileTypesRequest; //

const { status, data } = await apiInstance.storageAdminSetFileTypes(
    storageAdminSetFileTypesRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **storageAdminSetFileTypesRequest** | **StorageAdminSetFileTypesRequest**|  | |


### Return type

**StorageAdminListFileTypes200ResponseInner**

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

# **storageAdminSetLimits**
> StorageAdminSetLimits200Response storageAdminSetLimits(storageAdminSetLimitsRequest)


### Example

```typescript
import {
    StorageAdminApi,
    Configuration,
    StorageAdminSetLimitsRequest
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let storageAdminSetLimitsRequest: StorageAdminSetLimitsRequest; //

const { status, data } = await apiInstance.storageAdminSetLimits(
    storageAdminSetLimitsRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **storageAdminSetLimitsRequest** | **StorageAdminSetLimitsRequest**|  | |


### Return type

**StorageAdminSetLimits200Response**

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

# **storageAdminSetQuota**
> StorageAdminSetQuota200Response storageAdminSetQuota(storageAdminSetQuotaRequest)


### Example

```typescript
import {
    StorageAdminApi,
    Configuration,
    StorageAdminSetQuotaRequest
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

let storageAdminSetQuotaRequest: StorageAdminSetQuotaRequest; //

const { status, data } = await apiInstance.storageAdminSetQuota(
    storageAdminSetQuotaRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **storageAdminSetQuotaRequest** | **StorageAdminSetQuotaRequest**|  | |


### Return type

**StorageAdminSetQuota200Response**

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

# **storageAdminStatistics**
> StorageAdminStatistics200Response storageAdminStatistics()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

const { status, data } = await apiInstance.storageAdminStatistics();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**StorageAdminStatistics200Response**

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

# **storageAdminUsage**
> StorageAdminUsage200Response storageAdminUsage()


### Example

```typescript
import {
    StorageAdminApi,
    Configuration
} from '@stative/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageAdminApi(configuration);

const { status, data } = await apiInstance.storageAdminUsage();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**StorageAdminUsage200Response**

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

