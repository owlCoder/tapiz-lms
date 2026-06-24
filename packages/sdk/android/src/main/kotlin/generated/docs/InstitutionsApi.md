# InstitutionsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**institutionListFacultiesByUniversity**](InstitutionsApi.md#institutionListFacultiesByUniversity) | **GET** institutions/universities/{univId}/faculties |  |
| [**institutionListStudyProgramsByFaculty**](InstitutionsApi.md#institutionListStudyProgramsByFaculty) | **GET** institutions/faculties/{facId}/study-programs |  |
| [**institutionListUniversities**](InstitutionsApi.md#institutionListUniversities) | **GET** institutions/universities |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val univId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner> = webService.institutionListFacultiesByUniversity(univId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **univId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;InstitutionListFacultiesByUniversity200ResponseInner&gt;**](InstitutionListFacultiesByUniversity200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val facId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<InstitutionListStudyProgramsByFaculty200ResponseInner> = webService.institutionListStudyProgramsByFaculty(facId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **facId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;InstitutionListStudyProgramsByFaculty200ResponseInner&gt;**](InstitutionListStudyProgramsByFaculty200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<InstitutionListUniversities200ResponseInner> = webService.institutionListUniversities()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;InstitutionListUniversities200ResponseInner&gt;**](InstitutionListUniversities200ResponseInner.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

