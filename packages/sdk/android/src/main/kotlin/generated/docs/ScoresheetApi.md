# ScoresheetApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**scoreSheetGet**](ScoresheetApi.md#scoreSheetGet) | **GET** score-sheets/{id} |  |
| [**scoreSheetList**](ScoresheetApi.md#scoreSheetList) | **GET** score-sheets/ |  |
| [**scoreSheetSetCell**](ScoresheetApi.md#scoreSheetSetCell) | **PUT** score-sheets/cells |  |
| [**scoreSheetStudentSheet**](ScoresheetApi.md#scoreSheetStudentSheet) | **GET** score-sheets/student/sheet/{sheetId} |  |
| [**scoreSheetStudentSubjects**](ScoresheetApi.md#scoreSheetStudentSubjects) | **GET** score-sheets/student/subjects |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ScoresheetApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : ScoreSheetGet200Response = webService.scoreSheetGet(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**ScoreSheetGet200Response**](ScoreSheetGet200Response.md)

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
val webService = apiClient.createWebservice(ScoresheetApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ScoreSheetList200ResponseInner> = webService.scoreSheetList(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;ScoreSheetList200ResponseInner&gt;**](ScoreSheetList200ResponseInner.md)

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
val webService = apiClient.createWebservice(ScoresheetApi::class.java)
val scoreSheetSetCellRequest : ScoreSheetSetCellRequest =  // ScoreSheetSetCellRequest | 

launch(Dispatchers.IO) {
    val result : ScoreSheetSetCell200Response = webService.scoreSheetSetCell(scoreSheetSetCellRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **scoreSheetSetCellRequest** | [**ScoreSheetSetCellRequest**](ScoreSheetSetCellRequest.md)|  | |

### Return type

[**ScoreSheetSetCell200Response**](ScoreSheetSetCell200Response.md)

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
val webService = apiClient.createWebservice(ScoresheetApi::class.java)
val sheetId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : ScoreSheetStudentSheet200Response = webService.scoreSheetStudentSheet(sheetId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **sheetId** | **kotlin.Int**|  | |

### Return type

[**ScoreSheetStudentSheet200Response**](ScoreSheetStudentSheet200Response.md)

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
val webService = apiClient.createWebservice(ScoresheetApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<ScoreSheetStudentSubjects200ResponseInner> = webService.scoreSheetStudentSubjects()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;ScoreSheetStudentSubjects200ResponseInner&gt;**](ScoreSheetStudentSubjects200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

