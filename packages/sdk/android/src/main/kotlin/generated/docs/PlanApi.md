# PlanApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**planCatalog**](PlanApi.md#planCatalog) | **GET** plans/catalog |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
val webService = apiClient.createWebservice(PlanApi::class.java)

launch(Dispatchers.IO) {
    val result : PlanCatalog200Response = webService.planCatalog()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**PlanCatalog200Response**](PlanCatalog200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

