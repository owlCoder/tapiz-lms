# PlanAdminApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**planAdminCreate**](PlanAdminApi.md#planAdminCreate) | **POST** admin/plans |  |
| [**planAdminGet**](PlanAdminApi.md#planAdminGet) | **GET** admin/plans/{id} |  |
| [**planAdminList**](PlanAdminApi.md#planAdminList) | **GET** admin/plans |  |
| [**planAdminUpdate**](PlanAdminApi.md#planAdminUpdate) | **PUT** admin/plans/{id} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(PlanAdminApi::class.java)
val planAdminCreateRequest : PlanAdminCreateRequest =  // PlanAdminCreateRequest | 

launch(Dispatchers.IO) {
    val result : PlanAdminList200ResponseInner = webService.planAdminCreate(planAdminCreateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **planAdminCreateRequest** | [**PlanAdminCreateRequest**](PlanAdminCreateRequest.md)|  | |

### Return type

[**PlanAdminList200ResponseInner**](PlanAdminList200ResponseInner.md)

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
val webService = apiClient.createWebservice(PlanAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PlanAdminList200ResponseInner = webService.planAdminGet(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**PlanAdminList200ResponseInner**](PlanAdminList200ResponseInner.md)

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
val webService = apiClient.createWebservice(PlanAdminApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<PlanAdminList200ResponseInner> = webService.planAdminList()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;PlanAdminList200ResponseInner&gt;**](PlanAdminList200ResponseInner.md)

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
val webService = apiClient.createWebservice(PlanAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val planAdminUpdateRequest : PlanAdminUpdateRequest =  // PlanAdminUpdateRequest | 

launch(Dispatchers.IO) {
    val result : PlanAdminList200ResponseInner = webService.planAdminUpdate(id, planAdminUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **planAdminUpdateRequest** | [**PlanAdminUpdateRequest**](PlanAdminUpdateRequest.md)|  | |

### Return type

[**PlanAdminList200ResponseInner**](PlanAdminList200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

