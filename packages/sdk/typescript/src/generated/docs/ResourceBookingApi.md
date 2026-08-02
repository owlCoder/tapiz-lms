# ResourceBookingApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**resourceBookingAddRoomEquipment**](#resourcebookingaddroomequipment) | **POST** /resource-booking/rooms/{roomId}/equipment | |
|[**resourceBookingApprove**](#resourcebookingapprove) | **POST** /resource-booking/bookings/{bookingId}/approve | |
|[**resourceBookingCancel**](#resourcebookingcancel) | **DELETE** /resource-booking/bookings/{bookingId} | |
|[**resourceBookingCreate**](#resourcebookingcreate) | **POST** /resource-booking/bookings | |
|[**resourceBookingCreateResource**](#resourcebookingcreateresource) | **POST** /resource-booking/resources | |
|[**resourceBookingCreateRoom**](#resourcebookingcreateroom) | **POST** /resource-booking/rooms | |
|[**resourceBookingDeleteResource**](#resourcebookingdeleteresource) | **DELETE** /resource-booking/resources/{resourceId} | |
|[**resourceBookingDeleteRoom**](#resourcebookingdeleteroom) | **DELETE** /resource-booking/rooms/{roomId} | |
|[**resourceBookingGetRoomEquipmentForBooking**](#resourcebookinggetroomequipmentforbooking) | **GET** /resource-booking/bookable-rooms/{roomId}/equipment | |
|[**resourceBookingListBookable**](#resourcebookinglistbookable) | **GET** /resource-booking/bookable-resources | |
|[**resourceBookingListBookableRooms**](#resourcebookinglistbookablerooms) | **GET** /resource-booking/bookable-rooms | |
|[**resourceBookingListForResource**](#resourcebookinglistforresource) | **GET** /resource-booking/resources/{resourceId}/bookings | |
|[**resourceBookingListForResourceOnDate**](#resourcebookinglistforresourceondate) | **GET** /resource-booking/resources/{resourceId}/bookings/day | |
|[**resourceBookingListForRoom**](#resourcebookinglistforroom) | **GET** /resource-booking/rooms/{roomId}/bookings | |
|[**resourceBookingListForRoomOnDate**](#resourcebookinglistforroomondate) | **GET** /resource-booking/rooms/{roomId}/bookings/day | |
|[**resourceBookingListPending**](#resourcebookinglistpending) | **GET** /resource-booking/pending-bookings | |
|[**resourceBookingListResources**](#resourcebookinglistresources) | **GET** /resource-booking/resources | |
|[**resourceBookingListRoomEquipment**](#resourcebookinglistroomequipment) | **GET** /resource-booking/rooms/{roomId}/equipment | |
|[**resourceBookingListRooms**](#resourcebookinglistrooms) | **GET** /resource-booking/rooms | |
|[**resourceBookingMyBookings**](#resourcebookingmybookings) | **GET** /resource-booking/my-bookings | |
|[**resourceBookingReject**](#resourcebookingreject) | **POST** /resource-booking/bookings/{bookingId}/reject | |
|[**resourceBookingRemoveRoomEquipment**](#resourcebookingremoveroomequipment) | **DELETE** /resource-booking/rooms/{roomId}/equipment/{equipmentId} | |
|[**resourceBookingRequest**](#resourcebookingrequest) | **POST** /resource-booking/booking-requests | |
|[**resourceBookingUpdateResource**](#resourcebookingupdateresource) | **PATCH** /resource-booking/resources/{resourceId} | |
|[**resourceBookingUpdateRoom**](#resourcebookingupdateroom) | **PATCH** /resource-booking/rooms/{roomId} | |
|[**resourceBookingUpdateRoomEquipment**](#resourcebookingupdateroomequipment) | **PATCH** /resource-booking/rooms/{roomId}/equipment/{equipmentId} | |

# **resourceBookingAddRoomEquipment**
> ResourceBookingListRoomEquipment200ResponseInner resourceBookingAddRoomEquipment(resourceBookingAddRoomEquipmentRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingAddRoomEquipmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)
let resourceBookingAddRoomEquipmentRequest: ResourceBookingAddRoomEquipmentRequest; //

const { status, data } = await apiInstance.resourceBookingAddRoomEquipment(
    roomId,
    resourceBookingAddRoomEquipmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingAddRoomEquipmentRequest** | **ResourceBookingAddRoomEquipmentRequest**|  | |
| **roomId** | [**number**] |  | defaults to undefined|


### Return type

**ResourceBookingListRoomEquipment200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingApprove**
> ResourceBookingListForRoom200ResponseInner resourceBookingApprove(resourceBookingApproveRequest)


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

**ResourceBookingListForRoom200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingCreate**
> ResourceBookingListForRoom200ResponseInner resourceBookingCreate(resourceBookingCreateRequest)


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

**ResourceBookingListForRoom200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingCreateRoom**
> ResourceBookingListRooms200ResponseInner resourceBookingCreateRoom(resourceBookingCreateRoomRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingCreateRoomRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let resourceBookingCreateRoomRequest: ResourceBookingCreateRoomRequest; //

const { status, data } = await apiInstance.resourceBookingCreateRoom(
    resourceBookingCreateRoomRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingCreateRoomRequest** | **ResourceBookingCreateRoomRequest**|  | |


### Return type

**ResourceBookingListRooms200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingDeleteRoom**
> DraftDelete200Response resourceBookingDeleteRoom()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingDeleteRoom(
    roomId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|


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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingGetRoomEquipmentForBooking**
> Array<ResourceBookingListRoomEquipment200ResponseInner> resourceBookingGetRoomEquipmentForBooking()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingGetRoomEquipmentForBooking(
    roomId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|


### Return type

**Array<ResourceBookingListRoomEquipment200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListBookableRooms**
> Array<ResourceBookingListRooms200ResponseInner> resourceBookingListBookableRooms()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

const { status, data } = await apiInstance.resourceBookingListBookableRooms();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<ResourceBookingListRooms200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListForResource**
> Array<ResourceBookingListForRoom200ResponseInner> resourceBookingListForResource()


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

**Array<ResourceBookingListForRoom200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListForResourceOnDate**
> Array<ResourceBookingListForRoom200ResponseInner> resourceBookingListForResourceOnDate()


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
let tzOffsetMinutes: number; // (optional) (default to 0)

const { status, data } = await apiInstance.resourceBookingListForResourceOnDate(
    resourceId,
    date,
    tzOffsetMinutes
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceId** | [**number**] |  | defaults to undefined|
| **date** | [**string**] |  | defaults to undefined|
| **tzOffsetMinutes** | [**number**] |  | (optional) defaults to 0|


### Return type

**Array<ResourceBookingListForRoom200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListForRoom**
> Array<ResourceBookingListForRoom200ResponseInner> resourceBookingListForRoom()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingListForRoom(
    roomId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|


### Return type

**Array<ResourceBookingListForRoom200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListForRoomOnDate**
> Array<ResourceBookingListForRoom200ResponseInner> resourceBookingListForRoomOnDate()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)
let date: string; // (default to undefined)
let tzOffsetMinutes: number; // (optional) (default to 0)

const { status, data } = await apiInstance.resourceBookingListForRoomOnDate(
    roomId,
    date,
    tzOffsetMinutes
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|
| **date** | [**string**] |  | defaults to undefined|
| **tzOffsetMinutes** | [**number**] |  | (optional) defaults to 0|


### Return type

**Array<ResourceBookingListForRoom200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListPending**
> Array<ResourceBookingListForRoom200ResponseInner> resourceBookingListPending()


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

**Array<ResourceBookingListForRoom200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListRoomEquipment**
> Array<ResourceBookingListRoomEquipment200ResponseInner> resourceBookingListRoomEquipment()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingListRoomEquipment(
    roomId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|


### Return type

**Array<ResourceBookingListRoomEquipment200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingListRooms**
> Array<ResourceBookingListRooms200ResponseInner> resourceBookingListRooms()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

const { status, data } = await apiInstance.resourceBookingListRooms();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<ResourceBookingListRooms200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingMyBookings**
> Array<ResourceBookingListForRoom200ResponseInner> resourceBookingMyBookings()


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

**Array<ResourceBookingListForRoom200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingReject**
> ResourceBookingListForRoom200ResponseInner resourceBookingReject()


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

**ResourceBookingListForRoom200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingRemoveRoomEquipment**
> DraftDelete200Response resourceBookingRemoveRoomEquipment()


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)
let equipmentId: number; // (default to undefined)

const { status, data } = await apiInstance.resourceBookingRemoveRoomEquipment(
    roomId,
    equipmentId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|
| **equipmentId** | [**number**] |  | defaults to undefined|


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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingRequest**
> ResourceBookingListForRoom200ResponseInner resourceBookingRequest(resourceBookingRequestRequest)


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

**ResourceBookingListForRoom200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingUpdateRoom**
> ResourceBookingListRooms200ResponseInner resourceBookingUpdateRoom(resourceBookingUpdateRoomRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingUpdateRoomRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)
let resourceBookingUpdateRoomRequest: ResourceBookingUpdateRoomRequest; //

const { status, data } = await apiInstance.resourceBookingUpdateRoom(
    roomId,
    resourceBookingUpdateRoomRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingUpdateRoomRequest** | **ResourceBookingUpdateRoomRequest**|  | |
| **roomId** | [**number**] |  | defaults to undefined|


### Return type

**ResourceBookingListRooms200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **resourceBookingUpdateRoomEquipment**
> ResourceBookingListRoomEquipment200ResponseInner resourceBookingUpdateRoomEquipment(resourceBookingAddRoomEquipmentRequest)


### Example

```typescript
import {
    ResourceBookingApi,
    Configuration,
    ResourceBookingAddRoomEquipmentRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ResourceBookingApi(configuration);

let roomId: number; // (default to undefined)
let equipmentId: number; // (default to undefined)
let resourceBookingAddRoomEquipmentRequest: ResourceBookingAddRoomEquipmentRequest; //

const { status, data } = await apiInstance.resourceBookingUpdateRoomEquipment(
    roomId,
    equipmentId,
    resourceBookingAddRoomEquipmentRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **resourceBookingAddRoomEquipmentRequest** | **ResourceBookingAddRoomEquipmentRequest**|  | |
| **roomId** | [**number**] |  | defaults to undefined|
| **equipmentId** | [**number**] |  | defaults to undefined|


### Return type

**ResourceBookingListRoomEquipment200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

