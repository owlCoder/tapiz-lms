# TimetableApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**timetableApproveChangeRequest**](TimetableApi.md#timetableApproveChangeRequest) | **POST** timetable/change-requests/{requestId}/approve |  |
| [**timetableCheckEntryConflicts**](TimetableApi.md#timetableCheckEntryConflicts) | **GET** timetable/entries/{entryId}/conflicts |  |
| [**timetableCreateEntry**](TimetableApi.md#timetableCreateEntry) | **POST** timetable/versions/{versionId}/entries |  |
| [**timetableCreateRoomAvailability**](TimetableApi.md#timetableCreateRoomAvailability) | **POST** timetable/room-availability |  |
| [**timetableCreateStudentGroup**](TimetableApi.md#timetableCreateStudentGroup) | **POST** timetable/student-groups |  |
| [**timetableCreateTeacherAvailability**](TimetableApi.md#timetableCreateTeacherAvailability) | **POST** timetable/teacher-availability |  |
| [**timetableDeleteEntry**](TimetableApi.md#timetableDeleteEntry) | **DELETE** timetable/entries/{entryId} |  |
| [**timetableDeleteRoomAvailability**](TimetableApi.md#timetableDeleteRoomAvailability) | **DELETE** timetable/room-availability/{roomId}/{availabilityId} |  |
| [**timetableDeleteStudentGroup**](TimetableApi.md#timetableDeleteStudentGroup) | **DELETE** timetable/student-groups/{groupId} |  |
| [**timetableDeleteTeacherAvailability**](TimetableApi.md#timetableDeleteTeacherAvailability) | **DELETE** timetable/teacher-availability/{assistantId}/{availabilityId} |  |
| [**timetableDeleteVersion**](TimetableApi.md#timetableDeleteVersion) | **DELETE** timetable/versions/{versionId} |  |
| [**timetableGenerateVersion**](TimetableApi.md#timetableGenerateVersion) | **POST** timetable/versions/generate |  |
| [**timetableGetVersionHistory**](TimetableApi.md#timetableGetVersionHistory) | **GET** timetable/versions/{versionId}/history |  |
| [**timetableListEntries**](TimetableApi.md#timetableListEntries) | **GET** timetable/versions/{versionId}/entries |  |
| [**timetableListPendingChangeRequests**](TimetableApi.md#timetableListPendingChangeRequests) | **GET** timetable/pending-change-requests |  |
| [**timetableListRoomAvailability**](TimetableApi.md#timetableListRoomAvailability) | **GET** timetable/room-availability/{roomId} |  |
| [**timetableListStudentGroups**](TimetableApi.md#timetableListStudentGroups) | **GET** timetable/student-groups |  |
| [**timetableListTeacherAvailability**](TimetableApi.md#timetableListTeacherAvailability) | **GET** timetable/teacher-availability/{assistantId} |  |
| [**timetableListVersions**](TimetableApi.md#timetableListVersions) | **GET** timetable/versions |  |
| [**timetableLockEntry**](TimetableApi.md#timetableLockEntry) | **POST** timetable/entries/{entryId}/lock |  |
| [**timetableMyChangeRequests**](TimetableApi.md#timetableMyChangeRequests) | **GET** timetable/my-change-requests |  |
| [**timetableMyTimetable**](TimetableApi.md#timetableMyTimetable) | **GET** timetable/my-timetable |  |
| [**timetableMyTimetableForYear**](TimetableApi.md#timetableMyTimetableForYear) | **GET** timetable/my-timetable/current |  |
| [**timetablePublishVersion**](TimetableApi.md#timetablePublishVersion) | **POST** timetable/versions/{versionId}/publish |  |
| [**timetableRejectChangeRequest**](TimetableApi.md#timetableRejectChangeRequest) | **POST** timetable/change-requests/{requestId}/reject |  |
| [**timetableSubmitChangeRequest**](TimetableApi.md#timetableSubmitChangeRequest) | **POST** timetable/change-requests |  |
| [**timetableUnlockEntry**](TimetableApi.md#timetableUnlockEntry) | **DELETE** timetable/entries/{entryId}/lock |  |
| [**timetableUpdateEntry**](TimetableApi.md#timetableUpdateEntry) | **PATCH** timetable/entries/{entryId} |  |
| [**timetableUpdateStudentGroup**](TimetableApi.md#timetableUpdateStudentGroup) | **PATCH** timetable/student-groups/{groupId} |  |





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
val entryId : kotlin.Int = 56 // kotlin.Int | 
val dayOfWeek : kotlin.Int = 56 // kotlin.Int | 
val startTime : kotlin.String = startTime_example // kotlin.String | 
val endTime : kotlin.String = endTime_example // kotlin.String | 
val roomId : kotlin.Int = 56 // kotlin.Int | 
val instructorIds : kotlin.String = instructorIds_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner> = webService.timetableCheckEntryConflicts(entryId, dayOfWeek, startTime, endTime, roomId, instructorIds)
}
```

### Parameters
| **entryId** | **kotlin.Int**|  | |
| **dayOfWeek** | **kotlin.Int**|  | |
| **startTime** | **kotlin.String**|  | |
| **endTime** | **kotlin.String**|  | |
| **roomId** | **kotlin.Int**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **instructorIds** | **kotlin.String**|  | [optional] |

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
val timetableCreateRoomAvailabilityRequest : TimetableCreateRoomAvailabilityRequest =  // TimetableCreateRoomAvailabilityRequest | 

launch(Dispatchers.IO) {
    val result : TimetableListRoomAvailability200ResponseInner = webService.timetableCreateRoomAvailability(timetableCreateRoomAvailabilityRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableCreateRoomAvailabilityRequest** | [**TimetableCreateRoomAvailabilityRequest**](TimetableCreateRoomAvailabilityRequest.md)|  | |

### Return type

[**TimetableListRoomAvailability200ResponseInner**](TimetableListRoomAvailability200ResponseInner.md)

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
val timetableCreateStudentGroupRequest : TimetableCreateStudentGroupRequest =  // TimetableCreateStudentGroupRequest | 

launch(Dispatchers.IO) {
    val result : TimetableListStudentGroups200ResponseInner = webService.timetableCreateStudentGroup(timetableCreateStudentGroupRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableCreateStudentGroupRequest** | [**TimetableCreateStudentGroupRequest**](TimetableCreateStudentGroupRequest.md)|  | |

### Return type

[**TimetableListStudentGroups200ResponseInner**](TimetableListStudentGroups200ResponseInner.md)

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
val timetableCreateTeacherAvailabilityRequest : TimetableCreateTeacherAvailabilityRequest =  // TimetableCreateTeacherAvailabilityRequest | 

launch(Dispatchers.IO) {
    val result : TimetableListTeacherAvailability200ResponseInner = webService.timetableCreateTeacherAvailability(timetableCreateTeacherAvailabilityRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableCreateTeacherAvailabilityRequest** | [**TimetableCreateTeacherAvailabilityRequest**](TimetableCreateTeacherAvailabilityRequest.md)|  | |

### Return type

[**TimetableListTeacherAvailability200ResponseInner**](TimetableListTeacherAvailability200ResponseInner.md)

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
val roomId : kotlin.Int = 56 // kotlin.Int | 
val availabilityId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.timetableDeleteRoomAvailability(roomId, availabilityId)
}
```

### Parameters
| **roomId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **availabilityId** | **kotlin.Int**|  | |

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
val groupId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.timetableDeleteStudentGroup(groupId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **groupId** | **kotlin.Int**|  | |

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
val assistantId : kotlin.Int = 56 // kotlin.Int | 
val availabilityId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.timetableDeleteTeacherAvailability(assistantId, availabilityId)
}
```

### Parameters
| **assistantId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **availabilityId** | **kotlin.Int**|  | |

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
    val result : TimetableGenerateVersion200Response = webService.timetableGenerateVersion(timetableGenerateVersionRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableGenerateVersionRequest** | [**TimetableGenerateVersionRequest**](TimetableGenerateVersionRequest.md)|  | |

### Return type

[**TimetableGenerateVersion200Response**](TimetableGenerateVersion200Response.md)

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
val roomId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableListRoomAvailability200ResponseInner> = webService.timetableListRoomAvailability(roomId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **roomId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;TimetableListRoomAvailability200ResponseInner&gt;**](TimetableListRoomAvailability200ResponseInner.md)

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
    val result : kotlin.collections.List<TimetableListStudentGroups200ResponseInner> = webService.timetableListStudentGroups()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;TimetableListStudentGroups200ResponseInner&gt;**](TimetableListStudentGroups200ResponseInner.md)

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
val assistantId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableListTeacherAvailability200ResponseInner> = webService.timetableListTeacherAvailability(assistantId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **assistantId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;TimetableListTeacherAvailability200ResponseInner&gt;**](TimetableListTeacherAvailability200ResponseInner.md)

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
val entryId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner = webService.timetableLockEntry(entryId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **entryId** | **kotlin.Int**|  | |

### Return type

[**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**](TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner.md)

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
val academicYear : kotlin.String = academicYear_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TimetableMyTimetable200ResponseInner> = webService.timetableMyTimetableForYear(academicYear)
}
```

### Parameters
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

launch(Dispatchers.IO) {
    val result : TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner = webService.timetableUnlockEntry(entryId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **entryId** | **kotlin.Int**|  | |

### Return type

[**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**](TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner.md)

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




### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(TimetableApi::class.java)
val groupId : kotlin.Int = 56 // kotlin.Int | 
val timetableUpdateStudentGroupRequest : TimetableUpdateStudentGroupRequest =  // TimetableUpdateStudentGroupRequest | 

launch(Dispatchers.IO) {
    val result : TimetableListStudentGroups200ResponseInner = webService.timetableUpdateStudentGroup(groupId, timetableUpdateStudentGroupRequest)
}
```

### Parameters
| **groupId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **timetableUpdateStudentGroupRequest** | [**TimetableUpdateStudentGroupRequest**](TimetableUpdateStudentGroupRequest.md)|  | |

### Return type

[**TimetableListStudentGroups200ResponseInner**](TimetableListStudentGroups200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

