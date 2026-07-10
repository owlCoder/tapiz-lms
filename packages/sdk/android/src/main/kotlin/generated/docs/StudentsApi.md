# StudentsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**studentList**](StudentsApi.md#studentList) | **GET** students |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(StudentsApi::class.java)
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 
val search : kotlin.String = search_example // kotlin.String | 
val smer : kotlin.String = smer_example // kotlin.String | 
val enrollmentYear : kotlin.Int = 56 // kotlin.Int | 
val sortField : kotlin.String = sortField_example // kotlin.String | 
val sortDir : kotlin.String = sortDir_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : StudentList200Response = webService.studentList(page, limit, search, smer, enrollmentYear, sortField, sortDir)
}
```

### Parameters
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| **limit** | **kotlin.Int**|  | [optional] [default to 20] |
| **search** | **kotlin.String**|  | [optional] |
| **smer** | **kotlin.String**|  | [optional] |
| **enrollmentYear** | **kotlin.Int**|  | [optional] |
| **sortField** | **kotlin.String**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **sortDir** | **kotlin.String**|  | [optional] [default to SortDir.asc] [enum: asc, desc] |

### Return type

[**StudentList200Response**](StudentList200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

