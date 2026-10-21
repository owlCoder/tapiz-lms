# MaterialsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**materialCreate**](MaterialsApi.md#materialCreate) | **POST** materials/subject/{subjectId} |  |
| [**materialDelete**](MaterialsApi.md#materialDelete) | **DELETE** materials/{id} |  |
| [**materialDeleteAttachment**](MaterialsApi.md#materialDeleteAttachment) | **DELETE** materials/{id}/attachments/{attachmentId} |  |
| [**materialGetAttachmentDownloadUrl**](MaterialsApi.md#materialGetAttachmentDownloadUrl) | **GET** materials/attachments/{attachmentId}/download |  |
| [**materialGetById**](MaterialsApi.md#materialGetById) | **GET** materials/{id} |  |
| [**materialGetBySubject**](MaterialsApi.md#materialGetBySubject) | **GET** materials/subject/{subjectId} |  |
| [**materialGetBySubjectGrouped**](MaterialsApi.md#materialGetBySubjectGrouped) | **GET** materials/subject/{subjectId}/grouped |  |
| [**materialUpdate**](MaterialsApi.md#materialUpdate) | **PATCH** materials/{id} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 
val materialCreateRequest : MaterialCreateRequest =  // MaterialCreateRequest | 

launch(Dispatchers.IO) {
    val result : MaterialCreate201Response = webService.materialCreate(subjectId, materialCreateRequest)
}
```

### Parameters
| **subjectId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **materialCreateRequest** | [**MaterialCreateRequest**](MaterialCreateRequest.md)|  | |

### Return type

[**MaterialCreate201Response**](MaterialCreate201Response.md)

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.materialDelete(id)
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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val attachmentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.materialDeleteAttachment(id, attachmentId)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **attachmentId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val attachmentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostAttachmentDownload200Response = webService.materialGetAttachmentDownloadUrl(attachmentId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **attachmentId** | **kotlin.Int**|  | |

### Return type

[**PostAttachmentDownload200Response**](PostAttachmentDownload200Response.md)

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : MaterialGetById200Response = webService.materialGetById(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**MaterialGetById200Response**](MaterialGetById200Response.md)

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : MaterialGetBySubject200Response = webService.materialGetBySubject(subjectId, page, limit)
}
```

### Parameters
| **subjectId** | **kotlin.Int**|  | |
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **limit** | **kotlin.Int**|  | [optional] [default to 10] |

### Return type

[**MaterialGetBySubject200Response**](MaterialGetBySubject200Response.md)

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<MaterialGetBySubjectGrouped200ResponseInner> = webService.materialGetBySubjectGrouped(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;MaterialGetBySubjectGrouped200ResponseInner&gt;**](MaterialGetBySubjectGrouped200ResponseInner.md)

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val materialUpdateRequest : MaterialUpdateRequest =  // MaterialUpdateRequest | 

launch(Dispatchers.IO) {
    val result : MaterialCreate201Response = webService.materialUpdate(id, materialUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **materialUpdateRequest** | [**MaterialUpdateRequest**](MaterialUpdateRequest.md)|  | |

### Return type

[**MaterialCreate201Response**](MaterialCreate201Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

