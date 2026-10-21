# AcademicCalendarApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**academicCalendarList**](AcademicCalendarApi.md#academicCalendarList) | **GET** academic-calendar |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(AcademicCalendarApi::class.java)
val universityId : kotlin.Int = 56 // kotlin.Int | 
val facultyId : kotlin.Int = 56 // kotlin.Int | 
val startsAt : java.time.OffsetDateTime = 2013-10-20T19:20:30+01:00 // java.time.OffsetDateTime | 
val endsAt : java.time.OffsetDateTime = 2013-10-20T19:20:30+01:00 // java.time.OffsetDateTime | 
val academicYear : kotlin.String = academicYear_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : AcademicCalendarList200Response = webService.academicCalendarList(universityId, facultyId, startsAt, endsAt, academicYear)
}
```

### Parameters
| **universityId** | **kotlin.Int**|  | [optional] |
| **facultyId** | **kotlin.Int**|  | [optional] |
| **startsAt** | **java.time.OffsetDateTime**|  | [optional] |
| **endsAt** | **java.time.OffsetDateTime**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **academicYear** | **kotlin.String**|  | [optional] |

### Return type

[**AcademicCalendarList200Response**](AcademicCalendarList200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

