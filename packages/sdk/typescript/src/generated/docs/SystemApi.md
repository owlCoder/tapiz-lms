# SystemApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**healthLive**](#healthlive) | **GET** /health/live | |
|[**healthReady**](#healthready) | **GET** /health/ready | |
|[**healthStatus**](#healthstatus) | **GET** /health/status | |
|[**maintenanceCancelSchedule**](#maintenancecancelschedule) | **POST** /maintenance/schedule/cancel | |
|[**maintenanceSchedule**](#maintenanceschedule) | **POST** /maintenance/schedule | |
|[**maintenanceStart**](#maintenancestart) | **POST** /maintenance/start | |
|[**maintenanceStatus**](#maintenancestatus) | **GET** /maintenance/status | |
|[**maintenanceStop**](#maintenancestop) | **POST** /maintenance/stop | |

# **healthLive**
> HealthLive200Response healthLive()


### Example

```typescript
import {
    SystemApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

const { status, data } = await apiInstance.healthLive();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**HealthLive200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **healthReady**
> HealthReady200Response healthReady()


### Example

```typescript
import {
    SystemApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

const { status, data } = await apiInstance.healthReady();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**HealthReady200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **healthStatus**
> HealthStatus200Response healthStatus()


### Example

```typescript
import {
    SystemApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

const { status, data } = await apiInstance.healthStatus();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**HealthStatus200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **maintenanceCancelSchedule**
> MaintenanceCancelSchedule200Response maintenanceCancelSchedule()


### Example

```typescript
import {
    SystemApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

const { status, data } = await apiInstance.maintenanceCancelSchedule();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**MaintenanceCancelSchedule200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **maintenanceSchedule**
> MaintenanceSchedule201Response maintenanceSchedule(maintenanceScheduleRequest)


### Example

```typescript
import {
    SystemApi,
    Configuration,
    MaintenanceScheduleRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

let maintenanceScheduleRequest: MaintenanceScheduleRequest; //

const { status, data } = await apiInstance.maintenanceSchedule(
    maintenanceScheduleRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **maintenanceScheduleRequest** | **MaintenanceScheduleRequest**|  | |


### Return type

**MaintenanceSchedule201Response**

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

# **maintenanceStart**
> MaintenanceStatus200Response maintenanceStart(maintenanceStartRequest)


### Example

```typescript
import {
    SystemApi,
    Configuration,
    MaintenanceStartRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

let maintenanceStartRequest: MaintenanceStartRequest; //

const { status, data } = await apiInstance.maintenanceStart(
    maintenanceStartRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **maintenanceStartRequest** | **MaintenanceStartRequest**|  | |


### Return type

**MaintenanceStatus200Response**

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

# **maintenanceStatus**
> MaintenanceStatus200Response maintenanceStatus()


### Example

```typescript
import {
    SystemApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

const { status, data } = await apiInstance.maintenanceStatus();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**MaintenanceStatus200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **maintenanceStop**
> MaintenanceStop200Response maintenanceStop()


### Example

```typescript
import {
    SystemApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new SystemApi(configuration);

const { status, data } = await apiInstance.maintenanceStop();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**MaintenanceStop200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

