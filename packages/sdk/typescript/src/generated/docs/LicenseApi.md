# LicenseApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**licenseActivate**](#licenseactivate) | **POST** /licenses/activate | |
|[**licenseCurrent**](#licensecurrent) | **GET** /licenses/current | |

# **licenseActivate**
> LicenseActivate200Response licenseActivate(licenseActivateRequest)


### Example

```typescript
import {
    LicenseApi,
    Configuration,
    LicenseActivateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseApi(configuration);

let licenseActivateRequest: LicenseActivateRequest; //

const { status, data } = await apiInstance.licenseActivate(
    licenseActivateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseActivateRequest** | **LicenseActivateRequest**|  | |


### Return type

**LicenseActivate200Response**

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

# **licenseCurrent**
> LicenseCurrent200Response licenseCurrent()


### Example

```typescript
import {
    LicenseApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseApi(configuration);

const { status, data } = await apiInstance.licenseCurrent();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**LicenseCurrent200Response**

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

