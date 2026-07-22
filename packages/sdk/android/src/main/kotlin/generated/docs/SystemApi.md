# SystemApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**maintenanceCancelSchedule**](SystemApi.md#maintenanceCancelSchedule) | **POST** maintenance/schedule/cancel |  |
| [**maintenanceSchedule**](SystemApi.md#maintenanceSchedule) | **POST** maintenance/schedule |  |
| [**maintenanceStart**](SystemApi.md#maintenanceStart) | **POST** maintenance/start |  |
| [**maintenanceStatus**](SystemApi.md#maintenanceStatus) | **GET** maintenance/status |  |
| [**maintenanceStop**](SystemApi.md#maintenanceStop) | **POST** maintenance/stop |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(SystemApi::class.java)

launch(Dispatchers.IO) {
    val result : MaintenanceCancelSchedule200Response = webService.maintenanceCancelSchedule()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**MaintenanceCancelSchedule200Response**](MaintenanceCancelSchedule200Response.md)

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
val webService = apiClient.createWebservice(SystemApi::class.java)
val maintenanceScheduleRequest : MaintenanceScheduleRequest =  // MaintenanceScheduleRequest | 

launch(Dispatchers.IO) {
    val result : MaintenanceSchedule201Response = webService.maintenanceSchedule(maintenanceScheduleRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **maintenanceScheduleRequest** | [**MaintenanceScheduleRequest**](MaintenanceScheduleRequest.md)|  | |

### Return type

[**MaintenanceSchedule201Response**](MaintenanceSchedule201Response.md)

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
val webService = apiClient.createWebservice(SystemApi::class.java)
val maintenanceStartRequest : MaintenanceStartRequest =  // MaintenanceStartRequest | 

launch(Dispatchers.IO) {
    val result : MaintenanceStatus200Response = webService.maintenanceStart(maintenanceStartRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **maintenanceStartRequest** | [**MaintenanceStartRequest**](MaintenanceStartRequest.md)|  | |

### Return type

[**MaintenanceStatus200Response**](MaintenanceStatus200Response.md)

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
val webService = apiClient.createWebservice(SystemApi::class.java)

launch(Dispatchers.IO) {
    val result : MaintenanceStatus200Response = webService.maintenanceStatus()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**MaintenanceStatus200Response**](MaintenanceStatus200Response.md)

### Authorization

No authorization required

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
val webService = apiClient.createWebservice(SystemApi::class.java)

launch(Dispatchers.IO) {
    val result : MaintenanceStop200Response = webService.maintenanceStop()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**MaintenanceStop200Response**](MaintenanceStop200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

