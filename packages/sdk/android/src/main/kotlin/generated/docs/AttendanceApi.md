# AttendanceApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**attendanceBySession**](AttendanceApi.md#attendanceBySession) | **GET** attendance/by-session/{sessionId} |  |
| [**attendanceDelete**](AttendanceApi.md#attendanceDelete) | **DELETE** attendance/{id} |  |
| [**attendanceManualBulkAdd**](AttendanceApi.md#attendanceManualBulkAdd) | **POST** attendance/manual-bulk |  |
| [**attendanceMy**](AttendanceApi.md#attendanceMy) | **GET** attendance/my |  |
| [**attendanceMyAll**](AttendanceApi.md#attendanceMyAll) | **GET** attendance/my-all |  |
| [**attendanceMyQrToken**](AttendanceApi.md#attendanceMyQrToken) | **GET** attendance/my-qr-token |  |
| [**attendanceScan**](AttendanceApi.md#attendanceScan) | **POST** attendance/scan |  |
| [**attendanceScanStudent**](AttendanceApi.md#attendanceScanStudent) | **POST** attendance/scan-student |  |
| [**attendanceSessionRoster**](AttendanceApi.md#attendanceSessionRoster) | **GET** attendance/session-roster/{sessionId} |  |
| [**attendanceStats**](AttendanceApi.md#attendanceStats) | **GET** attendance/stats |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val sessionId : kotlin.Int = 56 // kotlin.Int |

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AttendanceBySession200ResponseInner> = webService.attendanceBySession(sessionId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **sessionId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;AttendanceBySession200ResponseInner&gt;**](AttendanceBySession200ResponseInner.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int |
val subjectId : kotlin.Int = 56 // kotlin.Int |

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.attendanceDelete(id, subjectId)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val attendanceManualBulkAddRequest : AttendanceManualBulkAddRequest =  // AttendanceManualBulkAddRequest |

launch(Dispatchers.IO) {
    val result : AttendanceManualBulkAdd201Response = webService.attendanceManualBulkAdd(attendanceManualBulkAddRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **attendanceManualBulkAddRequest** | [**AttendanceManualBulkAddRequest**](AttendanceManualBulkAddRequest.md)|  | |

### Return type

[**AttendanceManualBulkAdd201Response**](AttendanceManualBulkAdd201Response.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int |

launch(Dispatchers.IO) {
    val result : AttendanceMy200Response = webService.attendanceMy(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**AttendanceMy200Response**](AttendanceMy200Response.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)

launch(Dispatchers.IO) {
    val result : AttendanceMyAll200Response = webService.attendanceMyAll()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AttendanceMyAll200Response**](AttendanceMyAll200Response.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)

launch(Dispatchers.IO) {
    val result : AttendanceMyQrToken200Response = webService.attendanceMyQrToken()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AttendanceMyQrToken200Response**](AttendanceMyQrToken200Response.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val attendanceScanRequest : AttendanceScanRequest =  // AttendanceScanRequest |

launch(Dispatchers.IO) {
    val result : AttendanceScan200Response = webService.attendanceScan(attendanceScanRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **attendanceScanRequest** | [**AttendanceScanRequest**](AttendanceScanRequest.md)|  | |

### Return type

[**AttendanceScan200Response**](AttendanceScan200Response.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val attendanceScanStudentRequest : AttendanceScanStudentRequest =  // AttendanceScanStudentRequest |

launch(Dispatchers.IO) {
    val result : AttendanceScanStudent200Response = webService.attendanceScanStudent(attendanceScanStudentRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **attendanceScanStudentRequest** | [**AttendanceScanStudentRequest**](AttendanceScanStudentRequest.md)|  | |

### Return type

[**AttendanceScanStudent200Response**](AttendanceScanStudent200Response.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val sessionId : kotlin.Int = 56 // kotlin.Int |

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AttendanceSessionRoster200ResponseInner> = webService.attendanceSessionRoster(sessionId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **sessionId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;AttendanceSessionRoster200ResponseInner&gt;**](AttendanceSessionRoster200ResponseInner.md)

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
val webService = apiClient.createWebservice(AttendanceApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int |

launch(Dispatchers.IO) {
    val result : AttendanceStats200Response = webService.attendanceStats(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**AttendanceStats200Response**](AttendanceStats200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

