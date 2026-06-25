# DocumentsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**documentDelete**](DocumentsApi.md#documentDelete) | **DELETE** documents/{id} |  |
| [**documentFolderDelete**](DocumentsApi.md#documentFolderDelete) | **DELETE** document-folders/{id} |  |
| [**documentFolderUpdate**](DocumentsApi.md#documentFolderUpdate) | **PATCH** document-folders/{id} |  |
| [**documentMarkSharesSeen**](DocumentsApi.md#documentMarkSharesSeen) | **POST** documents/shared/seen |  |
| [**documentTree**](DocumentsApi.md#documentTree) | **GET** documents/subject/{subjectId}/tree |  |
| [**documentUnseenCount**](DocumentsApi.md#documentUnseenCount) | **GET** documents/shared/unseen-count |  |
| [**documentUpdate**](DocumentsApi.md#documentUpdate) | **PATCH** documents/{id} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(DocumentsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : ScoreSheetSetCell200Response = webService.documentDelete(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**ScoreSheetSetCell200Response**](ScoreSheetSetCell200Response.md)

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
val webService = apiClient.createWebservice(DocumentsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : ScoreSheetSetCell200Response = webService.documentFolderDelete(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**ScoreSheetSetCell200Response**](ScoreSheetSetCell200Response.md)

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
val webService = apiClient.createWebservice(DocumentsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val documentFolderUpdateRequest : DocumentFolderUpdateRequest =  // DocumentFolderUpdateRequest | 

launch(Dispatchers.IO) {
    val result : DocumentFolderUpdate200Response = webService.documentFolderUpdate(id, documentFolderUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **documentFolderUpdateRequest** | [**DocumentFolderUpdateRequest**](DocumentFolderUpdateRequest.md)|  | |

### Return type

[**DocumentFolderUpdate200Response**](DocumentFolderUpdate200Response.md)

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
val webService = apiClient.createWebservice(DocumentsApi::class.java)

launch(Dispatchers.IO) {
    val result : ScoreSheetSetCell200Response = webService.documentMarkSharesSeen()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ScoreSheetSetCell200Response**](ScoreSheetSetCell200Response.md)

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
val webService = apiClient.createWebservice(DocumentsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : DocumentTree200Response = webService.documentTree(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**DocumentTree200Response**](DocumentTree200Response.md)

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
val webService = apiClient.createWebservice(DocumentsApi::class.java)

launch(Dispatchers.IO) {
    val result : NotificationUnreadCount200Response = webService.documentUnseenCount()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**NotificationUnreadCount200Response**](NotificationUnreadCount200Response.md)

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
val webService = apiClient.createWebservice(DocumentsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val documentUpdateRequest : DocumentUpdateRequest =  // DocumentUpdateRequest | 

launch(Dispatchers.IO) {
    val result : DocumentUpdate200Response = webService.documentUpdate(id, documentUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **documentUpdateRequest** | [**DocumentUpdateRequest**](DocumentUpdateRequest.md)|  | |

### Return type

[**DocumentUpdate200Response**](DocumentUpdate200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

