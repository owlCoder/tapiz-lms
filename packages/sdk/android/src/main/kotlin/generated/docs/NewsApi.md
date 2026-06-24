# NewsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**newsListPublic**](NewsApi.md#newsListPublic) | **GET** news/public |  |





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

