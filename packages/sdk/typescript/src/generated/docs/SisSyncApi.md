# SisSyncApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**sisConflictList**](#sisconflictlist) | **GET** /sis-sync/connectors/{id}/conflicts | |
|[**sisConflictResolve**](#sisconflictresolve) | **POST** /sis-sync/connectors/{id}/conflicts/{conflictId}/resolve | |
|[**sisConnectorCreate**](#sisconnectorcreate) | **POST** /sis-sync/connectors | |
|[**sisConnectorDelete**](#sisconnectordelete) | **DELETE** /sis-sync/connectors/{id} | |
|[**sisConnectorGet**](#sisconnectorget) | **GET** /sis-sync/connectors/{id} | |
|[**sisConnectorList**](#sisconnectorlist) | **GET** /sis-sync/connectors | |
|[**sisConnectorPatch**](#sisconnectorpatch) | **PATCH** /sis-sync/connectors/{id} | |
|[**sisConnectorPreview**](#sisconnectorpreview) | **POST** /sis-sync/connectors/{id}/preview | |
|[**sisConnectorRun**](#sisconnectorrun) | **POST** /sis-sync/connectors/{id}/run | |
|[**sisConnectorTest**](#sisconnectortest) | **POST** /sis-sync/connectors/{id}/test | |
|[**sisMappingList**](#sismappinglist) | **GET** /sis-sync/connectors/{id}/mappings | |
|[**sisMappingUpsert**](#sismappingupsert) | **PUT** /sis-sync/connectors/{id}/mappings | |
|[**sisRunGet**](#sisrunget) | **GET** /sis-sync/connectors/{id}/runs/{runId} | |
|[**sisRunList**](#sisrunlist) | **GET** /sis-sync/connectors/{id}/runs | |

# **sisConflictList**
> Array<SisConflictList200ResponseInner> sisConflictList()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let status: 'open' | 'resolved' | 'ignored'; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConflictList(
    id,
    facultyId,
    status
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **status** | [**&#39;open&#39; | &#39;resolved&#39; | &#39;ignored&#39;**]**Array<&#39;open&#39; &#124; &#39;resolved&#39; &#124; &#39;ignored&#39;>** |  | (optional) defaults to undefined|


### Return type

**Array<SisConflictList200ResponseInner>**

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

# **sisConflictResolve**
> SisConflictList200ResponseInner sisConflictResolve(sisConflictResolveRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisConflictResolveRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let conflictId: number; // (default to undefined)
let sisConflictResolveRequest: SisConflictResolveRequest; //
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConflictResolve(
    id,
    conflictId,
    sisConflictResolveRequest,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisConflictResolveRequest** | **SisConflictResolveRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **conflictId** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConflictList200ResponseInner**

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

# **sisConnectorCreate**
> SisConnectorList200ResponseInner sisConnectorCreate(sisConnectorCreateRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisConnectorCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let sisConnectorCreateRequest: SisConnectorCreateRequest; //

const { status, data } = await apiInstance.sisConnectorCreate(
    sisConnectorCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisConnectorCreateRequest** | **SisConnectorCreateRequest**|  | |


### Return type

**SisConnectorList200ResponseInner**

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

# **sisConnectorDelete**
> SisConnectorDelete200Response sisConnectorDelete()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorDelete(
    id,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorDelete200Response**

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

# **sisConnectorGet**
> SisConnectorList200ResponseInner sisConnectorGet()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorGet(
    id,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorList200ResponseInner**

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

# **sisConnectorList**
> Array<SisConnectorList200ResponseInner> sisConnectorList()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorList(
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**Array<SisConnectorList200ResponseInner>**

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

# **sisConnectorPatch**
> SisConnectorList200ResponseInner sisConnectorPatch(sisConnectorPatchRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisConnectorPatchRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let sisConnectorPatchRequest: SisConnectorPatchRequest; //
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorPatch(
    id,
    sisConnectorPatchRequest,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisConnectorPatchRequest** | **SisConnectorPatchRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorList200ResponseInner**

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

# **sisConnectorPreview**
> SisConnectorPreview200Response sisConnectorPreview(sisConnectorTestRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisConnectorTestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let sisConnectorTestRequest: SisConnectorTestRequest; //
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorPreview(
    id,
    sisConnectorTestRequest,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisConnectorTestRequest** | **SisConnectorTestRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorPreview200Response**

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

# **sisConnectorRun**
> SisConnectorRun200Response sisConnectorRun(sisConnectorTestRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisConnectorTestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let sisConnectorTestRequest: SisConnectorTestRequest; //
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorRun(
    id,
    sisConnectorTestRequest,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisConnectorTestRequest** | **SisConnectorTestRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorRun200Response**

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

# **sisConnectorTest**
> SisConnectorTest200Response sisConnectorTest(sisConnectorTestRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisConnectorTestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let sisConnectorTestRequest: SisConnectorTestRequest; //
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisConnectorTest(
    id,
    sisConnectorTestRequest,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisConnectorTestRequest** | **SisConnectorTestRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorTest200Response**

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

# **sisMappingList**
> Array<SisMappingList200ResponseInner> sisMappingList()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisMappingList(
    id,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**Array<SisMappingList200ResponseInner>**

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

# **sisMappingUpsert**
> SisMappingList200ResponseInner sisMappingUpsert(sisMappingUpsertRequest)


### Example

```typescript
import {
    SisSyncApi,
    Configuration,
    SisMappingUpsertRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let sisMappingUpsertRequest: SisMappingUpsertRequest; //
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisMappingUpsert(
    id,
    sisMappingUpsertRequest,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **sisMappingUpsertRequest** | **SisMappingUpsertRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisMappingList200ResponseInner**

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

# **sisRunGet**
> SisConnectorRun200Response sisRunGet()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let runId: number; // (default to undefined)
let facultyId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.sisRunGet(
    id,
    runId,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **runId** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**SisConnectorRun200Response**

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

# **sisRunList**
> Array<SisConnectorRun200ResponseRun> sisRunList()


### Example

```typescript
import {
    SisSyncApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SisSyncApi(configuration);

let id: number; // (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let limit: number; // (optional) (default to 50)

const { status, data } = await apiInstance.sisRunList(
    id,
    facultyId,
    limit
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **limit** | [**number**] |  | (optional) defaults to 50|


### Return type

**Array<SisConnectorRun200ResponseRun>**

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

