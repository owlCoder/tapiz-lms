# OfficeHoursApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**officeHoursBookSlot**](OfficeHoursApi.md#officeHoursBookSlot) | **POST** office-hours/slots/{slotId}/book |  |
| [**officeHoursBySubject**](OfficeHoursApi.md#officeHoursBySubject) | **GET** office-hours/subject/{subjectId} |  |
| [**officeHoursCancelBooking**](OfficeHoursApi.md#officeHoursCancelBooking) | **DELETE** office-hours/slots/{slotId}/book |  |
| [**officeHoursMyBookings**](OfficeHoursApi.md#officeHoursMyBookings) | **GET** office-hours/my-bookings |  |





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
    val result : OfficeHoursBookSlot201Response = webService.officeHoursBookSlot(slotId, officeHoursBookSlotRequest)
}
```

### Parameters
| **slotId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **officeHoursBookSlotRequest** | [**OfficeHoursBookSlotRequest**](OfficeHoursBookSlotRequest.md)|  | |

### Return type

[**OfficeHoursBookSlot201Response**](OfficeHoursBookSlot201Response.md)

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
    val result : kotlin.collections.List<OfficeHoursBySubject200ResponseInner> = webService.officeHoursBySubject(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;OfficeHoursBySubject200ResponseInner&gt;**](OfficeHoursBySubject200ResponseInner.md)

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

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<OfficeHoursBookSlot201Response> = webService.officeHoursMyBookings()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;OfficeHoursBookSlot201Response&gt;**](OfficeHoursBookSlot201Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

