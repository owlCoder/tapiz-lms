# ResourceBookingApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**resourceBookingApprove**](#resourcebookingapprove) | **POST** /resource-booking/bookings/{bookingId}/approve | |
|[**resourceBookingCancel**](#resourcebookingcancel) | **DELETE** /resource-booking/bookings/{bookingId} | |
|[**resourceBookingCreate**](#resourcebookingcreate) | **POST** /resource-booking/bookings | |
|[**resourceBookingCreateResource**](#resourcebookingcreateresource) | **POST** /resource-booking/resources | |
|[**resourceBookingDeleteResource**](#resourcebookingdeleteresource) | **DELETE** /resource-booking/resources/{resourceId} | |
|[**resourceBookingListBookable**](#resourcebookinglistbookable) | **GET** /resource-booking/bookable-resources | |
|[**resourceBookingListForResource**](#resourcebookinglistforresource) | **GET** /resource-booking/resources/{resourceId}/bookings | |
|[**resourceBookingListForResourceOnDate**](#resourcebookinglistforresourceondate) | **GET** /resource-booking/resources/{resourceId}/bookings/day | |
|[**resourceBookingListPending**](#resourcebookinglistpending) | **GET** /resource-booking/pending-bookings | |
|[**resourceBookingListResources**](#resourcebookinglistresources) | **GET** /resource-booking/resources | |
|[**resourceBookingMyBookings**](#resourcebookingmybookings) | **GET** /resource-booking/my-bookings | |
|[**resourceBookingReject**](#resourcebookingreject) | **POST** /resource-booking/bookings/{bookingId}/reject | |
|[**resourceBookingRequest**](#resourcebookingrequest) | **POST** /resource-booking/booking-requests | |
|[**resourceBookingUpdateResource**](#resourcebookingupdateresource) | **PATCH** /resource-booking/resources/{resourceId} | |

# **resourceBookingApprove**
> ResourceBookingListForResource200ResponseInner resourceBookingApprove(resourceBookingApproveRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingApproveRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let bookingId: number; // (default to undefined)
let resourceBookingApproveRequest: ResourceBookingApproveRequest; //

const { status, data } = await apiInstance.resourceBookingApprove(
    bookingId,
    resourceBookingApproveRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingApproveRequest** | **ResourceBookingApproveRequest**|  | |
| **bookingId** | [**number**] |  | defaults to undefined|


### Return type

**ResourceBookingListForResource200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingCancel**
> DraftDelete200Response resourceBookingCancel()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let bookingId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingCancel(
    bookingId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bookingId** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingCreate**
> ResourceBookingListForResource200ResponseInner resourceBookingCreate(resourceBookingCreateRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceBookingCreateRequest: ResourceBookingCreateRequest; //

const { status, data } = await apiInstance.resourceBookingCreate(
    resourceBookingCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingCreateRequest** | **ResourceBookingCreateRequest**|  | |


### Return type

**ResourceBookingListForResource200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingCreateResource**
> ResourceBookingListResources200ResponseInner resourceBookingCreateResource(resourceBookingCreateResourceRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingCreateResourceRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceBookingCreateResourceRequest: ResourceBookingCreateResourceRequest; //

const { status, data } = await apiInstance.resourceBookingCreateResource(
    resourceBookingCreateResourceRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingCreateResourceRequest** | **ResourceBookingCreateResourceRequest**|  | |


### Return type

**ResourceBookingListResources200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingDeleteResource**
> DraftDelete200Response resourceBookingDeleteResource()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingDeleteResource(
    resourceId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceId** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListBookable**
> Array<ResourceBookingListResources200ResponseInner> resourceBookingListBookable()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

const { status, data } = await apiInstance.resourceBookingListBookable();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<ResourceBookingListResources200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListForResource**
> Array<ResourceBookingListForResource200ResponseInner> resourceBookingListForResource()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingListForResource(
    resourceId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceId** | [**number**] |  | defaults to undefined|


### Return type

**Array<ResourceBookingListForResource200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListForResourceOnDate**
> Array<ResourceBookingListForResource200ResponseInner> resourceBookingListForResourceOnDate()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceId: number; // (default to undefined)
let date: string; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingListForResourceOnDate(
    resourceId,
    date
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceId** | [**number**] |  | defaults to undefined|
| **date** | [**string**] |  | defaults to undefined|


### Return type

**Array<ResourceBookingListForResource200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListPending**
> Array<ResourceBookingListForResource200ResponseInner> resourceBookingListPending()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

const { status, data } = await apiInstance.resourceBookingListPending();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<ResourceBookingListForResource200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListResources**
> Array<ResourceBookingListResources200ResponseInner> resourceBookingListResources()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

const { status, data } = await apiInstance.resourceBookingListResources();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<ResourceBookingListResources200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingMyBookings**
> Array<ResourceBookingListForResource200ResponseInner> resourceBookingMyBookings()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

const { status, data } = await apiInstance.resourceBookingMyBookings();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<ResourceBookingListForResource200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingReject**
> ResourceBookingListForResource200ResponseInner resourceBookingReject()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let bookingId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingReject(
    bookingId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bookingId** | [**number**] |  | defaults to undefined|


### Return type

**ResourceBookingListForResource200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingRequest**
> ResourceBookingListForResource200ResponseInner resourceBookingRequest(resourceBookingRequestRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingRequestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceBookingRequestRequest: ResourceBookingRequestRequest; //

const { status, data } = await apiInstance.resourceBookingRequest(
    resourceBookingRequestRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingRequestRequest** | **ResourceBookingRequestRequest**|  | |


### Return type

**ResourceBookingListForResource200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingUpdateResource**
> ResourceBookingListResources200ResponseInner resourceBookingUpdateResource(resourceBookingUpdateResourceRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingUpdateResourceRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceId: number; // (default to undefined)
let resourceBookingUpdateResourceRequest: ResourceBookingUpdateResourceRequest; //

const { status, data } = await apiInstance.resourceBookingUpdateResource(
    resourceId,
    resourceBookingUpdateResourceRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingUpdateResourceRequest** | **ResourceBookingUpdateResourceRequest**|  | |
| **resourceId** | [**number**] |  | defaults to undefined|


### Return type

**ResourceBookingListResources200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

