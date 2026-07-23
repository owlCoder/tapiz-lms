# ResourceBookingApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**resourceBookingCancel**](ResourceBookingApi.md#resourceBookingCancel) | **DELETE** resource-booking/bookings/{bookingId} |  |
| [**resourceBookingCreate**](ResourceBookingApi.md#resourceBookingCreate) | **POST** resource-booking/bookings |  |
| [**resourceBookingCreateResource**](ResourceBookingApi.md#resourceBookingCreateResource) | **POST** resource-booking/resources |  |
| [**resourceBookingDeleteResource**](ResourceBookingApi.md#resourceBookingDeleteResource) | **DELETE** resource-booking/resources/{resourceId} |  |
| [**resourceBookingListBookable**](ResourceBookingApi.md#resourceBookingListBookable) | **GET** resource-booking/bookable-resources |  |
| [**resourceBookingListForResource**](ResourceBookingApi.md#resourceBookingListForResource) | **GET** resource-booking/resources/{resourceId}/bookings |  |
| [**resourceBookingListResources**](ResourceBookingApi.md#resourceBookingListResources) | **GET** resource-booking/resources |  |
| [**resourceBookingMyBookings**](ResourceBookingApi.md#resourceBookingMyBookings) | **GET** resource-booking/my-bookings |  |
| [**resourceBookingUpdateResource**](ResourceBookingApi.md#resourceBookingUpdateResource) | **PATCH** resource-booking/resources/{resourceId} |  |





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
    val result : ResourceBookingListForResource200ResponseInner = webService.resourceBookingCreate(resourceBookingCreateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceBookingCreateRequest** | [**ResourceBookingCreateRequest**](ResourceBookingCreateRequest.md)|  | |

### Return type

[**ResourceBookingListForResource200ResponseInner**](ResourceBookingListForResource200ResponseInner.md)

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
val resourceId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForResource200ResponseInner> = webService.resourceBookingListForResource(resourceId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **resourceId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForResource200ResponseInner&gt;**](ResourceBookingListForResource200ResponseInner.md)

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

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ResourceBookingListForResource200ResponseInner> = webService.resourceBookingMyBookings()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ResourceBookingListForResource200ResponseInner&gt;**](ResourceBookingListForResource200ResponseInner.md)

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

