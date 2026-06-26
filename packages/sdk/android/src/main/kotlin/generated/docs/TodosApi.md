# TodosApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**todoCreate**](TodosApi.md#todoCreate) | **POST** todos |  |
| [**todoDelete**](TodosApi.md#todoDelete) | **DELETE** todos/{id} |  |
| [**todoList**](TodosApi.md#todoList) | **GET** todos |  |
| [**todoUpdate**](TodosApi.md#todoUpdate) | **PATCH** todos/{id} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(TodosApi::class.java)
val todoCreateRequest : TodoCreateRequest =  // TodoCreateRequest | 

launch(Dispatchers.IO) {
    val result : TodoList200ResponseInner = webService.todoCreate(todoCreateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **todoCreateRequest** | [**TodoCreateRequest**](TodoCreateRequest.md)|  | |

### Return type

[**TodoList200ResponseInner**](TodoList200ResponseInner.md)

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
val webService = apiClient.createWebservice(TodosApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : TodoDelete200Response = webService.todoDelete(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**TodoDelete200Response**](TodoDelete200Response.md)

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
val webService = apiClient.createWebservice(TodosApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TodoList200ResponseInner> = webService.todoList()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;TodoList200ResponseInner&gt;**](TodoList200ResponseInner.md)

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
val webService = apiClient.createWebservice(TodosApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val todoUpdateRequest : TodoUpdateRequest =  // TodoUpdateRequest | 

launch(Dispatchers.IO) {
    val result : TodoList200ResponseInner = webService.todoUpdate(id, todoUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **todoUpdateRequest** | [**TodoUpdateRequest**](TodoUpdateRequest.md)|  | |

### Return type

[**TodoList200ResponseInner**](TodoList200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

