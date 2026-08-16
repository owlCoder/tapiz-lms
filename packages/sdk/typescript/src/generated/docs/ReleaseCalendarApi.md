# ReleaseCalendarApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**releaseCalendarList**](#releasecalendarlist) | **GET** /release-calendar | |
|[**releaseCalendarSchedule**](#releasecalendarschedule) | **POST** /release-calendar | |
|[**releaseCalendarUnschedule**](#releasecalendarunschedule) | **DELETE** /release-calendar/{id} | |
|[**releaseContentCatalog**](#releasecontentcatalog) | **GET** /release-calendar/catalog | |

# **releaseCalendarList**
> Array<ReleaseCalendarList200ResponseInner> releaseCalendarList()


### Example

```typescript
import {
    ReleaseCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ReleaseCalendarApi(configuration);

let startsAt: string; // (default to undefined)
let endsAt: string; // (default to undefined)
let subjectId: number; // (optional) (default to undefined)

const { status, data } = await apiInstance.releaseCalendarList(
    startsAt,
    endsAt,
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **startsAt** | [**string**] |  | defaults to undefined|
| **endsAt** | [**string**] |  | defaults to undefined|
| **subjectId** | [**number**] |  | (optional) defaults to undefined|


### Return type

**Array<ReleaseCalendarList200ResponseInner>**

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

# **releaseCalendarSchedule**
> ReleaseCalendarList200ResponseInner releaseCalendarSchedule(releaseCalendarScheduleRequest)


### Example

```typescript
import {
    ReleaseCalendarApi,
    Configuration,
    ReleaseCalendarScheduleRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ReleaseCalendarApi(configuration);

let releaseCalendarScheduleRequest: ReleaseCalendarScheduleRequest; //

const { status, data } = await apiInstance.releaseCalendarSchedule(
    releaseCalendarScheduleRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **releaseCalendarScheduleRequest** | **ReleaseCalendarScheduleRequest**|  | |


### Return type

**ReleaseCalendarList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **releaseCalendarUnschedule**
> releaseCalendarUnschedule()


### Example

```typescript
import {
    ReleaseCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ReleaseCalendarApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.releaseCalendarUnschedule(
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
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **releaseContentCatalog**
> Array<ReleaseContentCatalog200ResponseInner> releaseContentCatalog()


### Example

```typescript
import {
    ReleaseCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ReleaseCalendarApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.releaseContentCatalog(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**Array<ReleaseContentCatalog200ResponseInner>**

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

