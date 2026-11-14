# OauthApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**oauthAuthorize**](#oauthauthorize) | **POST** /oauth/authorize | |
|[**oauthConnectionList**](#oauthconnectionlist) | **GET** /oauth/connections | |
|[**oauthConnectionRevoke**](#oauthconnectionrevoke) | **DELETE** /oauth/connections/{id} | |
|[**oauthToken**](#oauthtoken) | **POST** /oauth/token | |
|[**oauthUserinfo**](#oauthuserinfo) | **GET** /oauth/userinfo | |

# **oauthAuthorize**
> OauthAuthorize200Response oauthAuthorize(oauthAuthorizeRequest)


### Example

```typescript
import {
    OauthApi,
    Configuration,
    OauthAuthorizeRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OauthApi(configuration);

let oauthAuthorizeRequest: OauthAuthorizeRequest; //

const { status, data } = await apiInstance.oauthAuthorize(
    oauthAuthorizeRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **oauthAuthorizeRequest** | **OauthAuthorizeRequest**|  | |


### Return type

**OauthAuthorize200Response**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **oauthConnectionList**
> Array<OauthConnectionList200ResponseInner> oauthConnectionList()


### Example

```typescript
import {
    OauthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OauthApi(configuration);

const { status, data } = await apiInstance.oauthConnectionList();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<OauthConnectionList200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **oauthConnectionRevoke**
> AuthUnlockSession200Response oauthConnectionRevoke()


### Example

```typescript
import {
    OauthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OauthApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.oauthConnectionRevoke(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AuthUnlockSession200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **oauthToken**
> OauthToken200Response oauthToken()


### Example

```typescript
import {
    OauthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OauthApi(configuration);

const { status, data } = await apiInstance.oauthToken();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**OauthToken200Response**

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
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **oauthUserinfo**
> OauthUserinfo200Response oauthUserinfo()


### Example

```typescript
import {
    OauthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OauthApi(configuration);

const { status, data } = await apiInstance.oauthUserinfo();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**OauthUserinfo200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

