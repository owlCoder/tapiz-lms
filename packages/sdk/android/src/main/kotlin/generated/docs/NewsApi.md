# NewsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**newsCreate**](NewsApi.md#newsCreate) | **POST** news |  |
| [**newsDelete**](NewsApi.md#newsDelete) | **DELETE** news/{id} |  |
| [**newsListAll**](NewsApi.md#newsListAll) | **GET** news |  |
| [**newsListPublic**](NewsApi.md#newsListPublic) | **GET** news/public |  |
| [**newsUpdate**](NewsApi.md#newsUpdate) | **PATCH** news/{id} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(NewsApi::class.java)
val newsCreateRequest : NewsCreateRequest =  // NewsCreateRequest | 

launch(Dispatchers.IO) {
    val result : NewsListPublic200ResponseInner = webService.newsCreate(newsCreateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **newsCreateRequest** | [**NewsCreateRequest**](NewsCreateRequest.md)|  | |

### Return type

[**NewsListPublic200ResponseInner**](NewsListPublic200ResponseInner.md)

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
val webService = apiClient.createWebservice(NewsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.newsDelete(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**NewsDelete200Response**](NewsDelete200Response.md)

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
val webService = apiClient.createWebservice(NewsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<NewsListPublic200ResponseInner> = webService.newsListAll()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;NewsListPublic200ResponseInner&gt;**](NewsListPublic200ResponseInner.md)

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
val webService = apiClient.createWebservice(NewsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<NewsListPublic200ResponseInner> = webService.newsListPublic()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;NewsListPublic200ResponseInner&gt;**](NewsListPublic200ResponseInner.md)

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
val webService = apiClient.createWebservice(NewsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val newsUpdateRequest : NewsUpdateRequest =  // NewsUpdateRequest | 

launch(Dispatchers.IO) {
    val result : NewsListPublic200ResponseInner = webService.newsUpdate(id, newsUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **newsUpdateRequest** | [**NewsUpdateRequest**](NewsUpdateRequest.md)|  | |

### Return type

[**NewsListPublic200ResponseInner**](NewsListPublic200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

