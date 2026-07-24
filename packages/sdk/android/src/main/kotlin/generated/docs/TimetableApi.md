# TimetableApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**timetableApproveChangeRequest**](TimetableApi.md#timetableApproveChangeRequest) | **POST** timetable/change-requests/{requestId}/approve |  |
| [**timetableCreateEntry**](TimetableApi.md#timetableCreateEntry) | **POST** timetable/versions/{versionId}/entries |  |
| [**timetableDeleteEntry**](TimetableApi.md#timetableDeleteEntry) | **DELETE** timetable/entries/{entryId} |  |
| [**timetableDeleteVersion**](TimetableApi.md#timetableDeleteVersion) | **DELETE** timetable/versions/{versionId} |  |
| [**timetableGenerateVersion**](TimetableApi.md#timetableGenerateVersion) | **POST** timetable/versions/generate |  |
| [**timetableGetVersionHistory**](TimetableApi.md#timetableGetVersionHistory) | **GET** timetable/versions/{versionId}/history |  |
| [**timetableListEntries**](TimetableApi.md#timetableListEntries) | **GET** timetable/versions/{versionId}/entries |  |
| [**timetableListPendingChangeRequests**](TimetableApi.md#timetableListPendingChangeRequests) | **GET** timetable/pending-change-requests |  |
| [**timetableListVersions**](TimetableApi.md#timetableListVersions) | **GET** timetable/versions |  |
| [**timetableMyChangeRequests**](TimetableApi.md#timetableMyChangeRequests) | **GET** timetable/my-change-requests |  |
| [**timetableMyTimetable**](TimetableApi.md#timetableMyTimetable) | **GET** timetable/my-timetable |  |
| [**timetablePublishVersion**](TimetableApi.md#timetablePublishVersion) | **POST** timetable/versions/{versionId}/publish |  |
| [**timetableRejectChangeRequest**](TimetableApi.md#timetableRejectChangeRequest) | **POST** timetable/change-requests/{requestId}/reject |  |
| [**timetableSubmitChangeRequest**](TimetableApi.md#timetableSubmitChangeRequest) | **POST** timetable/change-requests |  |
| [**timetableUpdateEntry**](TimetableApi.md#timetableUpdateEntry) | **PATCH** timetable/entries/{entryId} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(TimetableApi::class.java)
val requestId : kotlin.Int = 56 // kotlin.Int | 
val timetableApproveChangeRequestRequest : TimetableApproveChangeRequestRequest =  // TimetableApproveChangeRequestRequest | 

launch(Dispatchers.IO) {
    val result : TimetableSubmitChangeRequest201Response = webService.timetableApproveChangeRequest(requestId, timetableApproveChangeRequestRequest)
}
```

### Parameters
| **requestId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableApproveChangeRequestRequest** | [**TimetableApproveChangeRequestRequest**](TimetableApproveChangeRequestRequest.md)|  | |

### Return type

[**TimetableSubmitChangeRequest201Response**](TimetableSubmitChangeRequest201Response.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val versionId : kotlin.Int = 56 // kotlin.Int | 
val timetableCreateEntryRequest : TimetableCreateEntryRequest =  // TimetableCreateEntryRequest | 

launch(Dispatchers.IO) {
    val result : TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner = webService.timetableCreateEntry(versionId, timetableCreateEntryRequest)
}
```

### Parameters
| **versionId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableCreateEntryRequest** | [**TimetableCreateEntryRequest**](TimetableCreateEntryRequest.md)|  | |

### Return type

[**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**](TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val entryId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.timetableDeleteEntry(entryId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **entryId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val versionId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.timetableDeleteVersion(versionId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **versionId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val timetableGenerateVersionRequest : TimetableGenerateVersionRequest =  // TimetableGenerateVersionRequest | 

launch(Dispatchers.IO) {
    val result : TimetableListVersions200ResponseInner = webService.timetableGenerateVersion(timetableGenerateVersionRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableGenerateVersionRequest** | [**TimetableGenerateVersionRequest**](TimetableGenerateVersionRequest.md)|  | |

### Return type

[**TimetableListVersions200ResponseInner**](TimetableListVersions200ResponseInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val versionId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableGetVersionHistory200ResponseInner> = webService.timetableGetVersionHistory(versionId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **versionId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;TimetableGetVersionHistory200ResponseInner&gt;**](TimetableGetVersionHistory200ResponseInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val versionId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner> = webService.timetableListEntries(versionId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **versionId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner&gt;**](TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableSubmitChangeRequest201Response> = webService.timetableListPendingChangeRequests()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;TimetableSubmitChangeRequest201Response&gt;**](TimetableSubmitChangeRequest201Response.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableListVersions200ResponseInner> = webService.timetableListVersions()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;TimetableListVersions200ResponseInner&gt;**](TimetableListVersions200ResponseInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableSubmitChangeRequest201Response> = webService.timetableMyChangeRequests()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;TimetableSubmitChangeRequest201Response&gt;**](TimetableSubmitChangeRequest201Response.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val studyProgramId : kotlin.Int = 56 // kotlin.Int | 
val semester : kotlin.Int = 56 // kotlin.Int | 
val academicYear : kotlin.String = academicYear_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableMyTimetable200ResponseInner> = webService.timetableMyTimetable(studyProgramId, semester, academicYear)
}
```

### Parameters
| **studyProgramId** | **kotlin.Int**|  | |
| **semester** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **academicYear** | **kotlin.String**|  | |

### Return type

[**kotlin.collections.List&lt;TimetableMyTimetable200ResponseInner&gt;**](TimetableMyTimetable200ResponseInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val versionId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : TimetableListVersions200ResponseInner = webService.timetablePublishVersion(versionId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **versionId** | **kotlin.Int**|  | |

### Return type

[**TimetableListVersions200ResponseInner**](TimetableListVersions200ResponseInner.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val requestId : kotlin.Int = 56 // kotlin.Int | 
val timetableApproveChangeRequestRequest : TimetableApproveChangeRequestRequest =  // TimetableApproveChangeRequestRequest | 

launch(Dispatchers.IO) {
    val result : TimetableSubmitChangeRequest201Response = webService.timetableRejectChangeRequest(requestId, timetableApproveChangeRequestRequest)
}
```

### Parameters
| **requestId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableApproveChangeRequestRequest** | [**TimetableApproveChangeRequestRequest**](TimetableApproveChangeRequestRequest.md)|  | |

### Return type

[**TimetableSubmitChangeRequest201Response**](TimetableSubmitChangeRequest201Response.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val timetableSubmitChangeRequestRequest : TimetableSubmitChangeRequestRequest =  // TimetableSubmitChangeRequestRequest | 

launch(Dispatchers.IO) {
    val result : TimetableSubmitChangeRequest201Response = webService.timetableSubmitChangeRequest(timetableSubmitChangeRequestRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableSubmitChangeRequestRequest** | [**TimetableSubmitChangeRequestRequest**](TimetableSubmitChangeRequestRequest.md)|  | |

### Return type

[**TimetableSubmitChangeRequest201Response**](TimetableSubmitChangeRequest201Response.md)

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
val webService = apiClient.createWebservice(TimetableApi::class.java)
val entryId : kotlin.Int = 56 // kotlin.Int | 
val timetableUpdateEntryRequest : TimetableUpdateEntryRequest =  // TimetableUpdateEntryRequest | 

launch(Dispatchers.IO) {
    val result : TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner = webService.timetableUpdateEntry(entryId, timetableUpdateEntryRequest)
}
```

### Parameters
| **entryId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableUpdateEntryRequest** | [**TimetableUpdateEntryRequest**](TimetableUpdateEntryRequest.md)|  | |

### Return type

[**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**](TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

