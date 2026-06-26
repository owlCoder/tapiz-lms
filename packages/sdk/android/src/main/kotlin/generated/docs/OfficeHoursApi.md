# OfficeHoursApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**officeHoursBookSlot**](OfficeHoursApi.md#officeHoursBookSlot) | **POST** office-hours/slots/{slotId}/book |  |
| [**officeHoursBySubject**](OfficeHoursApi.md#officeHoursBySubject) | **GET** office-hours/subject/{subjectId} |  |
| [**officeHoursCancelBooking**](OfficeHoursApi.md#officeHoursCancelBooking) | **DELETE** office-hours/slots/{slotId}/book |  |
| [**officeHoursCreateSlot**](OfficeHoursApi.md#officeHoursCreateSlot) | **POST** office-hours/slots |  |
| [**officeHoursDeleteSlot**](OfficeHoursApi.md#officeHoursDeleteSlot) | **DELETE** office-hours/slots/{slotId} |  |
| [**officeHoursListSlots**](OfficeHoursApi.md#officeHoursListSlots) | **GET** office-hours/slots |  |
| [**officeHoursMyBookings**](OfficeHoursApi.md#officeHoursMyBookings) | **GET** office-hours/my-bookings |  |
| [**officeHoursSlotBookings**](OfficeHoursApi.md#officeHoursSlotBookings) | **GET** office-hours/slots/{slotId}/bookings |  |
| [**officeHoursUpdateSlot**](OfficeHoursApi.md#officeHoursUpdateSlot) | **PATCH** office-hours/slots/{slotId} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val slotId : kotlin.Int = 56 // kotlin.Int | 
val officeHoursBookSlotRequest : OfficeHoursBookSlotRequest =  // OfficeHoursBookSlotRequest | 

launch(Dispatchers.IO) {
    val result : OfficeHoursSlotBookings200ResponseInner = webService.officeHoursBookSlot(slotId, officeHoursBookSlotRequest)
}
```

### Parameters
| **slotId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **officeHoursBookSlotRequest** | [**OfficeHoursBookSlotRequest**](OfficeHoursBookSlotRequest.md)|  | |

### Return type

[**OfficeHoursSlotBookings200ResponseInner**](OfficeHoursSlotBookings200ResponseInner.md)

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<OfficeHoursListSlots200ResponseInner> = webService.officeHoursBySubject(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;OfficeHoursListSlots200ResponseInner&gt;**](OfficeHoursListSlots200ResponseInner.md)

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val slotId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.officeHoursCancelBooking(slotId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **slotId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val officeHoursCreateSlotRequest : OfficeHoursCreateSlotRequest =  // OfficeHoursCreateSlotRequest | 

launch(Dispatchers.IO) {
    val result : OfficeHoursListSlots200ResponseInner = webService.officeHoursCreateSlot(officeHoursCreateSlotRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **officeHoursCreateSlotRequest** | [**OfficeHoursCreateSlotRequest**](OfficeHoursCreateSlotRequest.md)|  | |

### Return type

[**OfficeHoursListSlots200ResponseInner**](OfficeHoursListSlots200ResponseInner.md)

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val slotId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.officeHoursDeleteSlot(slotId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **slotId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val upcoming : kotlin.String = upcoming_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<OfficeHoursListSlots200ResponseInner> = webService.officeHoursListSlots(upcoming)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **upcoming** | **kotlin.String**|  | [optional] [default to Upcoming.&#x60;true&#x60;] [enum: true, false] |

### Return type

[**kotlin.collections.List&lt;OfficeHoursListSlots200ResponseInner&gt;**](OfficeHoursListSlots200ResponseInner.md)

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<OfficeHoursSlotBookings200ResponseInner> = webService.officeHoursMyBookings()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;OfficeHoursSlotBookings200ResponseInner&gt;**](OfficeHoursSlotBookings200ResponseInner.md)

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val slotId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<OfficeHoursSlotBookings200ResponseInner> = webService.officeHoursSlotBookings(slotId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **slotId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;OfficeHoursSlotBookings200ResponseInner&gt;**](OfficeHoursSlotBookings200ResponseInner.md)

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
val webService = apiClient.createWebservice(OfficeHoursApi::class.java)
val slotId : kotlin.Int = 56 // kotlin.Int | 
val officeHoursCreateSlotRequest : OfficeHoursCreateSlotRequest =  // OfficeHoursCreateSlotRequest | 

launch(Dispatchers.IO) {
    val result : OfficeHoursListSlots200ResponseInner = webService.officeHoursUpdateSlot(slotId, officeHoursCreateSlotRequest)
}
```

### Parameters
| **slotId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **officeHoursCreateSlotRequest** | [**OfficeHoursCreateSlotRequest**](OfficeHoursCreateSlotRequest.md)|  | |

### Return type

[**OfficeHoursListSlots200ResponseInner**](OfficeHoursListSlots200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

