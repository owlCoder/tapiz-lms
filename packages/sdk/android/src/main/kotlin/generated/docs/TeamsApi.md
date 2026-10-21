# TeamsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**teamMyTeam**](TeamsApi.md#teamMyTeam) | **GET** teams/subjects/{subjectId}/my |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(TeamsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : TeamMyTeam200Response = webService.teamMyTeam(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**TeamMyTeam200Response**](TeamMyTeam200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

