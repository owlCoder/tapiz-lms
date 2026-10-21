# PostsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**postAttachmentDownload**](PostsApi.md#postAttachmentDownload) | **GET** posts/attachments/{attachmentId}/download |  |
| [**postCreate**](PostsApi.md#postCreate) | **POST** posts/subject/{subjectId} |  |
| [**postDelete**](PostsApi.md#postDelete) | **DELETE** posts/{id} |  |
| [**postGetById**](PostsApi.md#postGetById) | **GET** posts/{id} |  |
| [**postListBySubject**](PostsApi.md#postListBySubject) | **GET** posts/subject/{subjectId} |  |
| [**postUpdate**](PostsApi.md#postUpdate) | **PATCH** posts/{id} |  |
| [**postVotePoll**](PostsApi.md#postVotePoll) | **POST** posts/{id}/poll/vote |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(PostsApi::class.java)
val attachmentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostAttachmentDownload200Response = webService.postAttachmentDownload(attachmentId)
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
val webService = apiClient.createWebservice(PostsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 
val postCreateRequest : PostCreateRequest =  // PostCreateRequest | 

launch(Dispatchers.IO) {
    val result : PostCreate201Response = webService.postCreate(subjectId, postCreateRequest)
}
```

### Parameters
| **subjectId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **postCreateRequest** | [**PostCreateRequest**](PostCreateRequest.md)|  | |

### Return type

[**PostCreate201Response**](PostCreate201Response.md)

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
val webService = apiClient.createWebservice(PostsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.postDelete(id)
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
val webService = apiClient.createWebservice(PostsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostGetById200Response = webService.postGetById(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**PostGetById200Response**](PostGetById200Response.md)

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
val webService = apiClient.createWebservice(PostsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostListBySubject200Response = webService.postListBySubject(subjectId, page, limit)
}
```

### Parameters
| **subjectId** | **kotlin.Int**|  | |
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **limit** | **kotlin.Int**|  | [optional] [default to 10] |

### Return type

[**PostListBySubject200Response**](PostListBySubject200Response.md)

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
val webService = apiClient.createWebservice(PostsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val postUpdateRequest : PostUpdateRequest =  // PostUpdateRequest | 

launch(Dispatchers.IO) {
    val result : PostCreate201Response = webService.postUpdate(id, postUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **postUpdateRequest** | [**PostUpdateRequest**](PostUpdateRequest.md)|  | |

### Return type

[**PostCreate201Response**](PostCreate201Response.md)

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
val webService = apiClient.createWebservice(PostsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val postVotePollRequest : PostVotePollRequest =  // PostVotePollRequest | 

launch(Dispatchers.IO) {
    val result : PostVotePoll200Response = webService.postVotePoll(id, postVotePollRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **postVotePollRequest** | [**PostVotePollRequest**](PostVotePollRequest.md)|  | |

### Return type

[**PostVotePoll200Response**](PostVotePoll200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

