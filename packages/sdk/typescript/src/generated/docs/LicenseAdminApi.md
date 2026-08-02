# LicenseAdminApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**licenseAdminActivate**](#licenseadminactivate) | **POST** /admin/licenses/activate | |
|[**licenseAdminDeactivate**](#licenseadmindeactivate) | **POST** /admin/licenses/{id}/deactivate | |
|[**licenseAdminDelete**](#licenseadmindelete) | **DELETE** /admin/licenses/{id} | |
|[**licenseAdminExtend**](#licenseadminextend) | **POST** /admin/licenses/{id}/extend | |
|[**licenseAdminGet**](#licenseadminget) | **GET** /admin/licenses/{id} | |
|[**licenseAdminIssue**](#licenseadminissue) | **POST** /admin/licenses | |
|[**licenseAdminList**](#licenseadminlist) | **GET** /admin/licenses | |
|[**licenseAdminReactivate**](#licenseadminreactivate) | **POST** /admin/licenses/{id}/reactivate | |
|[**licenseAdminRevoke**](#licenseadminrevoke) | **POST** /admin/licenses/{id}/revoke | |
|[**licenseAdminSend**](#licenseadminsend) | **POST** /admin/licenses/{id}/send | |
|[**licenseAdminUpgrade**](#licenseadminupgrade) | **POST** /admin/licenses/{id}/upgrade | |

# **licenseAdminActivate**
> LicenseActivate200Response licenseAdminActivate(licenseAdminActivateRequest)


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration,
    LicenseAdminActivateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let licenseAdminActivateRequest: LicenseAdminActivateRequest; //

const { status, data } = await apiInstance.licenseAdminActivate(
    licenseAdminActivateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseAdminActivateRequest** | **LicenseAdminActivateRequest**|  | |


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

# **licenseAdminDeactivate**
> LicenseActivate200Response licenseAdminDeactivate()


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.licenseAdminDeactivate(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**LicenseActivate200Response**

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

# **licenseAdminDelete**
> licenseAdminDelete()


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.licenseAdminDelete(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **licenseAdminExtend**
> LicenseActivate200Response licenseAdminExtend(licenseAdminExtendRequest)


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration,
    LicenseAdminExtendRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)
let licenseAdminExtendRequest: LicenseAdminExtendRequest; //

const { status, data } = await apiInstance.licenseAdminExtend(
    id,
    licenseAdminExtendRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseAdminExtendRequest** | **LicenseAdminExtendRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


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

# **licenseAdminGet**
> LicenseActivate200ResponseLicense licenseAdminGet()


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.licenseAdminGet(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**LicenseActivate200ResponseLicense**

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

# **licenseAdminIssue**
> LicenseActivate200Response licenseAdminIssue(licenseAdminIssueRequest)


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration,
    LicenseAdminIssueRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let licenseAdminIssueRequest: LicenseAdminIssueRequest; //

const { status, data } = await apiInstance.licenseAdminIssue(
    licenseAdminIssueRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseAdminIssueRequest** | **LicenseAdminIssueRequest**|  | |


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
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **licenseAdminList**
> Array<LicenseActivate200ResponseLicense> licenseAdminList()


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let status: 'unused' | 'active' | 'revoked' | 'expired' | 'deactivated'; // (optional) (default to undefined)
let plan: 'starter' | 'pro' | 'institution'; // (optional) (default to undefined)
let isTrial: boolean; // (optional) (default to undefined)
let search: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.licenseAdminList(
    status,
    plan,
    isTrial,
    search
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **status** | [**&#39;unused&#39; | &#39;active&#39; | &#39;revoked&#39; | &#39;expired&#39; | &#39;deactivated&#39;**]**Array<&#39;unused&#39; &#124; &#39;active&#39; &#124; &#39;revoked&#39; &#124; &#39;expired&#39; &#124; &#39;deactivated&#39;>** |  | (optional) defaults to undefined|
| **plan** | [**&#39;starter&#39; | &#39;pro&#39; | &#39;institution&#39;**]**Array<&#39;starter&#39; &#124; &#39;pro&#39; &#124; &#39;institution&#39;>** |  | (optional) defaults to undefined|
| **isTrial** | [**boolean**] |  | (optional) defaults to undefined|
| **search** | [**string**] |  | (optional) defaults to undefined|


### Return type

**Array<LicenseActivate200ResponseLicense>**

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

# **licenseAdminReactivate**
> LicenseActivate200Response licenseAdminReactivate()


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.licenseAdminReactivate(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**LicenseActivate200Response**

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

# **licenseAdminRevoke**
> LicenseActivate200Response licenseAdminRevoke(licenseAdminRevokeRequest)


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration,
    LicenseAdminRevokeRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)
let licenseAdminRevokeRequest: LicenseAdminRevokeRequest; //

const { status, data } = await apiInstance.licenseAdminRevoke(
    id,
    licenseAdminRevokeRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseAdminRevokeRequest** | **LicenseAdminRevokeRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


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

# **licenseAdminSend**
> LicenseActivate200Response licenseAdminSend(licenseAdminSendRequest)


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration,
    LicenseAdminSendRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)
let licenseAdminSendRequest: LicenseAdminSendRequest; //

const { status, data } = await apiInstance.licenseAdminSend(
    id,
    licenseAdminSendRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseAdminSendRequest** | **LicenseAdminSendRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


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

# **licenseAdminUpgrade**
> LicenseActivate200Response licenseAdminUpgrade(licenseAdminIssueRequest)


### Example

```typescript
import {
    LicenseAdminApi,
    Configuration,
    LicenseAdminIssueRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new LicenseAdminApi(configuration);

let id: number; // (default to undefined)
let licenseAdminIssueRequest: LicenseAdminIssueRequest; //

const { status, data } = await apiInstance.licenseAdminUpgrade(
    id,
    licenseAdminIssueRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **licenseAdminIssueRequest** | **LicenseAdminIssueRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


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
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

