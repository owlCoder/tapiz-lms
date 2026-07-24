# ResourceBookingApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**resourceBookingAddRoomEquipment**](ResourceBookingApi.md#resourceBookingAddRoomEquipment) | **POST** resource-booking/rooms/{roomId}/equipment |  |
| [**resourceBookingApprove**](ResourceBookingApi.md#resourceBookingApprove) | **POST** resource-booking/bookings/{bookingId}/approve |  |
| [**resourceBookingCancel**](ResourceBookingApi.md#resourceBookingCancel) | **DELETE** resource-booking/bookings/{bookingId} |  |
| [**resourceBookingCreate**](ResourceBookingApi.md#resourceBookingCreate) | **POST** resource-booking/bookings |  |
| [**resourceBookingCreateResource**](ResourceBookingApi.md#resourceBookingCreateResource) | **POST** resource-booking/resources |  |
| [**resourceBookingCreateRoom**](ResourceBookingApi.md#resourceBookingCreateRoom) | **POST** resource-booking/rooms |  |
| [**resourceBookingDeleteResource**](ResourceBookingApi.md#resourceBookingDeleteResource) | **DELETE** resource-booking/resources/{resourceId} |  |
| [**resourceBookingDeleteRoom**](ResourceBookingApi.md#resourceBookingDeleteRoom) | **DELETE** resource-booking/rooms/{roomId} |  |
| [**resourceBookingGetRoomEquipmentForBooking**](ResourceBookingApi.md#resourceBookingGetRoomEquipmentForBooking) | **GET** resource-booking/bookable-rooms/{roomId}/equipment |  |
| [**resourceBookingListBookable**](ResourceBookingApi.md#resourceBookingListBookable) | **GET** resource-booking/bookable-resources |  |
| [**resourceBookingListBookableRooms**](ResourceBookingApi.md#resourceBookingListBookableRooms) | **GET** resource-booking/bookable-rooms |  |
| [**resourceBookingListForResource**](ResourceBookingApi.md#resourceBookingListForResource) | **GET** resource-booking/resources/{resourceId}/bookings |  |
| [**resourceBookingListForResourceOnDate**](ResourceBookingApi.md#resourceBookingListForResourceOnDate) | **GET** resource-booking/resources/{resourceId}/bookings/day |  |
| [**resourceBookingListForRoom**](ResourceBookingApi.md#resourceBookingListForRoom) | **GET** resource-booking/rooms/{roomId}/bookings |  |
| [**resourceBookingListForRoomOnDate**](ResourceBookingApi.md#resourceBookingListForRoomOnDate) | **GET** resource-booking/rooms/{roomId}/bookings/day |  |
| [**resourceBookingListPending**](ResourceBookingApi.md#resourceBookingListPending) | **GET** resource-booking/pending-bookings |  |
| [**resourceBookingListResources**](ResourceBookingApi.md#resourceBookingListResources) | **GET** resource-booking/resources |  |
| [**resourceBookingListRoomEquipment**](ResourceBookingApi.md#resourceBookingListRoomEquipment) | **GET** resource-booking/rooms/{roomId}/equipment |  |
| [**resourceBookingListRooms**](ResourceBookingApi.md#resourceBookingListRooms) | **GET** resource-booking/rooms |  |
| [**resourceBookingMyBookings**](ResourceBookingApi.md#resourceBookingMyBookings) | **GET** resource-booking/my-bookings |  |
| [**resourceBookingReject**](ResourceBookingApi.md#resourceBookingReject) | **POST** resource-booking/bookings/{bookingId}/reject |  |
| [**resourceBookingRemoveRoomEquipment**](ResourceBookingApi.md#resourceBookingRemoveRoomEquipment) | **DELETE** resource-booking/rooms/{roomId}/equipment/{equipmentId} |  |
| [**resourceBookingRequest**](ResourceBookingApi.md#resourceBookingRequest) | **POST** resource-booking/booking-requests |  |
| [**resourceBookingUpdateResource**](ResourceBookingApi.md#resourceBookingUpdateResource) | **PATCH** resource-booking/resources/{resourceId} |  |
| [**resourceBookingUpdateRoom**](ResourceBookingApi.md#resourceBookingUpdateRoom) | **PATCH** resource-booking/rooms/{roomId} |  |
| [**resourceBookingUpdateRoomEquipment**](ResourceBookingApi.md#resourceBookingUpdateRoomEquipment) | **PATCH** resource-booking/rooms/{roomId}/equipment/{equipmentId} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 
val resourceBookingAddRoomEquipmentRequest : ResourceBookingAddRoomEquipmentRequest =  // ResourceBookingAddRoomEquipmentRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListRoomEquipment200ResponseInner = webService.resourceBookingAddRoomEquipment(roomId, resourceBookingAddRoomEquipmentRequest)
}
```

### Parameters
| **roomId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingAddRoomEquipmentRequest** | [**ResourceBookingAddRoomEquipmentRequest**](ResourceBookingAddRoomEquipmentRequest.md)|  | |

### Return type

[**ResourceBookingListRoomEquipment200ResponseInner**](ResourceBookingListRoomEquipment200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val bookingId : kotlin.Int = 56 // kotlin.Int | 
val resourceBookingApproveRequest : ResourceBookingApproveRequest =  // ResourceBookingApproveRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListForRoom200ResponseInner = webService.resourceBookingApprove(bookingId, resourceBookingApproveRequest)
}
```

### Parameters
| **bookingId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingApproveRequest** | [**ResourceBookingApproveRequest**](ResourceBookingApproveRequest.md)|  | |

### Return type

[**ResourceBookingListForRoom200ResponseInner**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val bookingId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.resourceBookingCancel(bookingId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **bookingId** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceBookingCreateRequest : ResourceBookingCreateRequest =  // ResourceBookingCreateRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListForRoom200ResponseInner = webService.resourceBookingCreate(resourceBookingCreateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingCreateRequest** | [**ResourceBookingCreateRequest**](ResourceBookingCreateRequest.md)|  | |

### Return type

[**ResourceBookingListForRoom200ResponseInner**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceBookingCreateResourceRequest : ResourceBookingCreateResourceRequest =  // ResourceBookingCreateResourceRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListResources200ResponseInner = webService.resourceBookingCreateResource(resourceBookingCreateResourceRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingCreateResourceRequest** | [**ResourceBookingCreateResourceRequest**](ResourceBookingCreateResourceRequest.md)|  | |

### Return type

[**ResourceBookingListResources200ResponseInner**](ResourceBookingListResources200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceBookingCreateRoomRequest : ResourceBookingCreateRoomRequest =  // ResourceBookingCreateRoomRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListRooms200ResponseInner = webService.resourceBookingCreateRoom(resourceBookingCreateRoomRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingCreateRoomRequest** | [**ResourceBookingCreateRoomRequest**](ResourceBookingCreateRoomRequest.md)|  | |

### Return type

[**ResourceBookingListRooms200ResponseInner**](ResourceBookingListRooms200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.resourceBookingDeleteResource(resourceId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceId** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.resourceBookingDeleteRoom(roomId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **roomId** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListRoomEquipment200ResponseInner> = webService.resourceBookingGetRoomEquipmentForBooking(roomId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **roomId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListRoomEquipment200ResponseInner&gt;**](ResourceBookingListRoomEquipment200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListResources200ResponseInner> = webService.resourceBookingListBookable()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListResources200ResponseInner&gt;**](ResourceBookingListResources200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListRooms200ResponseInner> = webService.resourceBookingListBookableRooms()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListRooms200ResponseInner&gt;**](ResourceBookingListRooms200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForRoom200ResponseInner> = webService.resourceBookingListForResource(resourceId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInner&gt;**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceId : kotlin.Int = 56 // kotlin.Int | 
val date : kotlin.String = date_example // kotlin.String | 
val tzOffsetMinutes : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForRoom200ResponseInner> = webService.resourceBookingListForResourceOnDate(resourceId, date, tzOffsetMinutes)
}
```

### Parameters
| **resourceId** | **kotlin.Int**|  | |
| **date** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **tzOffsetMinutes** | **kotlin.Int**|  | [optional] [default to 0] |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInner&gt;**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForRoom200ResponseInner> = webService.resourceBookingListForRoom(roomId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **roomId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInner&gt;**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 
val date : kotlin.String = date_example // kotlin.String | 
val tzOffsetMinutes : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForRoom200ResponseInner> = webService.resourceBookingListForRoomOnDate(roomId, date, tzOffsetMinutes)
}
```

### Parameters
| **roomId** | **kotlin.Int**|  | |
| **date** | **kotlin.String**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **tzOffsetMinutes** | **kotlin.Int**|  | [optional] [default to 0] |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInner&gt;**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForRoom200ResponseInner> = webService.resourceBookingListPending()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInner&gt;**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListResources200ResponseInner> = webService.resourceBookingListResources()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListResources200ResponseInner&gt;**](ResourceBookingListResources200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListRoomEquipment200ResponseInner> = webService.resourceBookingListRoomEquipment(roomId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **roomId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListRoomEquipment200ResponseInner&gt;**](ResourceBookingListRoomEquipment200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListRooms200ResponseInner> = webService.resourceBookingListRooms()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListRooms200ResponseInner&gt;**](ResourceBookingListRooms200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForRoom200ResponseInner> = webService.resourceBookingMyBookings()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInner&gt;**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val bookingId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListForRoom200ResponseInner = webService.resourceBookingReject(bookingId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **bookingId** | **kotlin.Int**|  | |

### Return type

[**ResourceBookingListForRoom200ResponseInner**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 
val equipmentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.resourceBookingRemoveRoomEquipment(roomId, equipmentId)
}
```

### Parameters
| **roomId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **equipmentId** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceBookingRequestRequest : ResourceBookingRequestRequest =  // ResourceBookingRequestRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListForRoom200ResponseInner = webService.resourceBookingRequest(resourceBookingRequestRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingRequestRequest** | [**ResourceBookingRequestRequest**](ResourceBookingRequestRequest.md)|  | |

### Return type

[**ResourceBookingListForRoom200ResponseInner**](ResourceBookingListForRoom200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val resourceId : kotlin.Int = 56 // kotlin.Int | 
val resourceBookingUpdateResourceRequest : ResourceBookingUpdateResourceRequest =  // ResourceBookingUpdateResourceRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListResources200ResponseInner = webService.resourceBookingUpdateResource(resourceId, resourceBookingUpdateResourceRequest)
}
```

### Parameters
| **resourceId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingUpdateResourceRequest** | [**ResourceBookingUpdateResourceRequest**](ResourceBookingUpdateResourceRequest.md)|  | |

### Return type

[**ResourceBookingListResources200ResponseInner**](ResourceBookingListResources200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 
val resourceBookingUpdateRoomRequest : ResourceBookingUpdateRoomRequest =  // ResourceBookingUpdateRoomRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListRooms200ResponseInner = webService.resourceBookingUpdateRoom(roomId, resourceBookingUpdateRoomRequest)
}
```

### Parameters
| **roomId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingUpdateRoomRequest** | [**ResourceBookingUpdateRoomRequest**](ResourceBookingUpdateRoomRequest.md)|  | |

### Return type

[**ResourceBookingListRooms200ResponseInner**](ResourceBookingListRooms200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ResourceBookingApi::class.java)
val roomId : kotlin.Int = 56 // kotlin.Int | 
val equipmentId : kotlin.Int = 56 // kotlin.Int | 
val resourceBookingAddRoomEquipmentRequest : ResourceBookingAddRoomEquipmentRequest =  // ResourceBookingAddRoomEquipmentRequest | 

launch(Dispatchers.IO) {
    val result : ResourceBookingListRoomEquipment200ResponseInner = webService.resourceBookingUpdateRoomEquipment(roomId, equipmentId, resourceBookingAddRoomEquipmentRequest)
}
```

### Parameters
| **roomId** | **kotlin.Int**|  | |
| **equipmentId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingAddRoomEquipmentRequest** | [**ResourceBookingAddRoomEquipmentRequest**](ResourceBookingAddRoomEquipmentRequest.md)|  | |

### Return type

[**ResourceBookingListRoomEquipment200ResponseInner**](ResourceBookingListRoomEquipment200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

