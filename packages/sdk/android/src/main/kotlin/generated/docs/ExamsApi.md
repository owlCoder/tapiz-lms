# ExamsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**examMyTerms**](ExamsApi.md#examMyTerms) | **GET** exams/my |  |
| [**examRegister**](ExamsApi.md#examRegister) | **POST** exams/terms/{id}/register |  |
| [**examUnregister**](ExamsApi.md#examUnregister) | **DELETE** exams/terms/{id}/register |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ExamsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ExamMyTerms200ResponseInner> = webService.examMyTerms()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ExamMyTerms200ResponseInner&gt;**](ExamMyTerms200ResponseInner.md)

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
val webService = apiClient.createWebservice(ExamsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val examRegisterRequest : ExamRegisterRequest =  // ExamRegisterRequest | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.examRegister(id, examRegisterRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **examRegisterRequest** | [**ExamRegisterRequest**](ExamRegisterRequest.md)|  | |

### Return type

[**NewsDelete200Response**](NewsDelete200Response.md)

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
val webService = apiClient.createWebservice(ExamsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.examUnregister(id)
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

