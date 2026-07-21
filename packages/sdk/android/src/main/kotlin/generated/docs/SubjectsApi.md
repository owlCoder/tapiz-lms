# SubjectsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**subjectActivate**](SubjectsApi.md#subjectActivate) | **PATCH** subjects/{id}/activate |  |
| [**subjectDeactivate**](SubjectsApi.md#subjectDeactivate) | **DELETE** subjects/{id} |  |
| [**subjectEnrollByCode**](SubjectsApi.md#subjectEnrollByCode) | **POST** subjects/enroll-by-code |  |
| [**subjectEnrollStudent**](SubjectsApi.md#subjectEnrollStudent) | **POST** subjects/{id}/enroll |  |
| [**subjectEnrollStudentsBulk**](SubjectsApi.md#subjectEnrollStudentsBulk) | **POST** subjects/{id}/enroll-bulk |  |
| [**subjectGetAvailableStudents**](SubjectsApi.md#subjectGetAvailableStudents) | **GET** subjects/{subjectId}/available-students |  |
| [**subjectGetBrowsable**](SubjectsApi.md#subjectGetBrowsable) | **GET** subjects/browsable |  |
| [**subjectGetEnrolled**](SubjectsApi.md#subjectGetEnrolled) | **GET** subjects/enrolled |  |
| [**subjectGetMy**](SubjectsApi.md#subjectGetMy) | **GET** subjects/my |  |
| [**subjectGetMyInactive**](SubjectsApi.md#subjectGetMyInactive) | **GET** subjects/my/inactive |  |
| [**subjectGetStudents**](SubjectsApi.md#subjectGetStudents) | **GET** subjects/{id}/students |  |
| [**subjectRegenerateEnrollCode**](SubjectsApi.md#subjectRegenerateEnrollCode) | **POST** subjects/{id}/enroll-code |  |
| [**subjectSelfEnroll**](SubjectsApi.md#subjectSelfEnroll) | **POST** subjects/{id}/self-enroll |  |
| [**subjectUnenrollStudent**](SubjectsApi.md#subjectUnenrollStudent) | **DELETE** subjects/{id}/enroll/{studentId} |  |
| [**subjectUpdate**](SubjectsApi.md#subjectUpdate) | **PATCH** subjects/{id} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.subjectActivate(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.subjectDeactivate(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val subjectEnrollByCodeRequest : SubjectEnrollByCodeRequest =  // SubjectEnrollByCodeRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.subjectEnrollByCode(subjectEnrollByCodeRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectEnrollByCodeRequest** | [**SubjectEnrollByCodeRequest**](SubjectEnrollByCodeRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val subjectEnrollStudentRequest : SubjectEnrollStudentRequest =  // SubjectEnrollStudentRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.subjectEnrollStudent(id, subjectEnrollStudentRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectEnrollStudentRequest** | [**SubjectEnrollStudentRequest**](SubjectEnrollStudentRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val subjectEnrollStudentsBulkRequest : SubjectEnrollStudentsBulkRequest =  // SubjectEnrollStudentsBulkRequest | 

launch(Dispatchers.IO) {
    val result : SubjectEnrollStudentsBulk200Response = webService.subjectEnrollStudentsBulk(id, subjectEnrollStudentsBulkRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectEnrollStudentsBulkRequest** | [**SubjectEnrollStudentsBulkRequest**](SubjectEnrollStudentsBulkRequest.md)|  | |

### Return type

[**SubjectEnrollStudentsBulk200Response**](SubjectEnrollStudentsBulk200Response.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 
val smer : kotlin.String = smer_example // kotlin.String | 
val enrollmentYear : kotlin.Int = 56 // kotlin.Int | 
val search : kotlin.String = search_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : SubjectGetAvailableStudents200Response = webService.subjectGetAvailableStudents(subjectId, page, limit, smer, enrollmentYear, search)
}
```

### Parameters
| **subjectId** | **kotlin.Int**|  | |
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| **limit** | **kotlin.Int**|  | [optional] [default to 10] |
| **smer** | **kotlin.String**|  | [optional] |
| **enrollmentYear** | **kotlin.Int**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **search** | **kotlin.String**|  | [optional] |

### Return type

[**SubjectGetAvailableStudents200Response**](SubjectGetAvailableStudents200Response.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<SubjectGetMy200ResponseInner> = webService.subjectGetBrowsable()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;SubjectGetMy200ResponseInner&gt;**](SubjectGetMy200ResponseInner.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<SubjectGetMy200ResponseInner> = webService.subjectGetEnrolled()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;SubjectGetMy200ResponseInner&gt;**](SubjectGetMy200ResponseInner.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<SubjectGetMy200ResponseInner> = webService.subjectGetMy()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;SubjectGetMy200ResponseInner&gt;**](SubjectGetMy200ResponseInner.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<SubjectGetMy200ResponseInner> = webService.subjectGetMyInactive()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;SubjectGetMy200ResponseInner&gt;**](SubjectGetMy200ResponseInner.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<SubjectGetStudents200ResponseInner> = webService.subjectGetStudents(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;SubjectGetStudents200ResponseInner&gt;**](SubjectGetStudents200ResponseInner.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : SubjectRegenerateEnrollCode200Response = webService.subjectRegenerateEnrollCode(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**SubjectRegenerateEnrollCode200Response**](SubjectRegenerateEnrollCode200Response.md)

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.subjectSelfEnroll(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val studentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.subjectUnenrollStudent(id, studentId)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **studentId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(SubjectsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val subjectUpdateRequest : SubjectUpdateRequest =  // SubjectUpdateRequest | 

launch(Dispatchers.IO) {
    val result : SubjectGetMy200ResponseInner = webService.subjectUpdate(id, subjectUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectUpdateRequest** | [**SubjectUpdateRequest**](SubjectUpdateRequest.md)|  | |

### Return type

[**SubjectGetMy200ResponseInner**](SubjectGetMy200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

