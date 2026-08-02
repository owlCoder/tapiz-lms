# StorageSettingsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**storageSettingsCurrent**](#storagesettingscurrent) | **GET** /storage-settings/current | |
|[**storageSettingsDisableByos**](#storagesettingsdisablebyos) | **DELETE** /storage-settings/byos | |
|[**storageSettingsEnableByos**](#storagesettingsenablebyos) | **PUT** /storage-settings/byos | |

# **storageSettingsCurrent**
> StorageSettingsCurrent200Response storageSettingsCurrent()


### Example

```typescript
import {
    StorageSettingsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageSettingsApi(configuration);

const { status, data } = await apiInstance.storageSettingsCurrent();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**StorageSettingsCurrent200Response**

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

# **storageSettingsDisableByos**
> StorageSettingsCurrent200Response storageSettingsDisableByos()


### Example

```typescript
import {
    StorageSettingsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageSettingsApi(configuration);

const { status, data } = await apiInstance.storageSettingsDisableByos();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**StorageSettingsCurrent200Response**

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

# **storageSettingsEnableByos**
> StorageSettingsCurrent200Response storageSettingsEnableByos(storageSettingsEnableByosRequest)


### Example

```typescript
import {
    StorageSettingsApi,
    Configuration,
    StorageSettingsEnableByosRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new StorageSettingsApi(configuration);

let storageSettingsEnableByosRequest: StorageSettingsEnableByosRequest; //

const { status, data } = await apiInstance.storageSettingsEnableByos(
    storageSettingsEnableByosRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **storageSettingsEnableByosRequest** | **StorageSettingsEnableByosRequest**|  | |


### Return type

**StorageSettingsCurrent200Response**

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

