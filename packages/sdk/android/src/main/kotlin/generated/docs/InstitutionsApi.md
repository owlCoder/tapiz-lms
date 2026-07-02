# InstitutionsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**adminInstitutionCreateChair**](InstitutionsApi.md#adminInstitutionCreateChair) | **POST** institutions/admin/chairs |  |
| [**adminInstitutionCreateDepartment**](InstitutionsApi.md#adminInstitutionCreateDepartment) | **POST** institutions/admin/departments |  |
| [**adminInstitutionCreateFaculty**](InstitutionsApi.md#adminInstitutionCreateFaculty) | **POST** institutions/admin/faculties |  |
| [**adminInstitutionCreateUniversity**](InstitutionsApi.md#adminInstitutionCreateUniversity) | **POST** institutions/admin/universities |  |
| [**adminInstitutionDeleteChair**](InstitutionsApi.md#adminInstitutionDeleteChair) | **DELETE** institutions/admin/chairs/{id} |  |
| [**adminInstitutionDeleteDepartment**](InstitutionsApi.md#adminInstitutionDeleteDepartment) | **DELETE** institutions/admin/departments/{id} |  |
| [**adminInstitutionDeleteFaculty**](InstitutionsApi.md#adminInstitutionDeleteFaculty) | **DELETE** institutions/admin/faculties/{id} |  |
| [**adminInstitutionDeleteUniversity**](InstitutionsApi.md#adminInstitutionDeleteUniversity) | **DELETE** institutions/admin/universities/{id} |  |
| [**adminInstitutionListChairsByDepartment**](InstitutionsApi.md#adminInstitutionListChairsByDepartment) | **GET** institutions/admin/departments/{deptId}/chairs |  |
| [**adminInstitutionListDepartmentsByFaculty**](InstitutionsApi.md#adminInstitutionListDepartmentsByFaculty) | **GET** institutions/admin/faculties/{facId}/departments |  |
| [**adminInstitutionSetFacultyLicense**](InstitutionsApi.md#adminInstitutionSetFacultyLicense) | **PATCH** institutions/admin/faculties/{id}/license |  |
| [**adminInstitutionSetUniversityLicense**](InstitutionsApi.md#adminInstitutionSetUniversityLicense) | **PATCH** institutions/admin/universities/{id}/license |  |
| [**adminInstitutionUpdateChair**](InstitutionsApi.md#adminInstitutionUpdateChair) | **PATCH** institutions/admin/chairs/{id} |  |
| [**adminInstitutionUpdateDepartment**](InstitutionsApi.md#adminInstitutionUpdateDepartment) | **PATCH** institutions/admin/departments/{id} |  |
| [**adminInstitutionUpdateFaculty**](InstitutionsApi.md#adminInstitutionUpdateFaculty) | **PATCH** institutions/admin/faculties/{id} |  |
| [**adminInstitutionUpdateUniversity**](InstitutionsApi.md#adminInstitutionUpdateUniversity) | **PATCH** institutions/admin/universities/{id} |  |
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
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val adminInstitutionCreateChairRequest : AdminInstitutionCreateChairRequest =  // AdminInstitutionCreateChairRequest | 

launch(Dispatchers.IO) {
    val result : AdminInstitutionListChairsByDepartment200ResponseInner = webService.adminInstitutionCreateChair(adminInstitutionCreateChairRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionCreateChairRequest** | [**AdminInstitutionCreateChairRequest**](AdminInstitutionCreateChairRequest.md)|  | |

### Return type

[**AdminInstitutionListChairsByDepartment200ResponseInner**](AdminInstitutionListChairsByDepartment200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val adminInstitutionCreateDepartmentRequest : AdminInstitutionCreateDepartmentRequest =  // AdminInstitutionCreateDepartmentRequest | 

launch(Dispatchers.IO) {
    val result : AdminInstitutionListDepartmentsByFaculty200ResponseInner = webService.adminInstitutionCreateDepartment(adminInstitutionCreateDepartmentRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionCreateDepartmentRequest** | [**AdminInstitutionCreateDepartmentRequest**](AdminInstitutionCreateDepartmentRequest.md)|  | |

### Return type

[**AdminInstitutionListDepartmentsByFaculty200ResponseInner**](AdminInstitutionListDepartmentsByFaculty200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val adminInstitutionCreateFacultyRequest : AdminInstitutionCreateFacultyRequest =  // AdminInstitutionCreateFacultyRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListFacultiesByUniversity200ResponseInner = webService.adminInstitutionCreateFaculty(adminInstitutionCreateFacultyRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionCreateFacultyRequest** | [**AdminInstitutionCreateFacultyRequest**](AdminInstitutionCreateFacultyRequest.md)|  | |

### Return type

[**InstitutionListFacultiesByUniversity200ResponseInner**](InstitutionListFacultiesByUniversity200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val adminInstitutionCreateUniversityRequest : AdminInstitutionCreateUniversityRequest =  // AdminInstitutionCreateUniversityRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListUniversities200ResponseInner = webService.adminInstitutionCreateUniversity(adminInstitutionCreateUniversityRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionCreateUniversityRequest** | [**AdminInstitutionCreateUniversityRequest**](AdminInstitutionCreateUniversityRequest.md)|  | |

### Return type

[**InstitutionListUniversities200ResponseInner**](InstitutionListUniversities200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminInstitutionDeleteChair(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminInstitutionDeleteDepartment(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminInstitutionDeleteFaculty(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminInstitutionDeleteUniversity(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val deptId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AdminInstitutionListChairsByDepartment200ResponseInner> = webService.adminInstitutionListChairsByDepartment(deptId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **deptId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;AdminInstitutionListChairsByDepartment200ResponseInner&gt;**](AdminInstitutionListChairsByDepartment200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val facId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AdminInstitutionListDepartmentsByFaculty200ResponseInner> = webService.adminInstitutionListDepartmentsByFaculty(facId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **facId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;AdminInstitutionListDepartmentsByFaculty200ResponseInner&gt;**](AdminInstitutionListDepartmentsByFaculty200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    webService.adminInstitutionSetFacultyLicense(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

null (empty response body)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    webService.adminInstitutionSetUniversityLicense(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

null (empty response body)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminInstitutionUpdateChairRequest : AdminInstitutionUpdateChairRequest =  // AdminInstitutionUpdateChairRequest | 

launch(Dispatchers.IO) {
    val result : AdminInstitutionListChairsByDepartment200ResponseInner = webService.adminInstitutionUpdateChair(id, adminInstitutionUpdateChairRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionUpdateChairRequest** | [**AdminInstitutionUpdateChairRequest**](AdminInstitutionUpdateChairRequest.md)|  | |

### Return type

[**AdminInstitutionListChairsByDepartment200ResponseInner**](AdminInstitutionListChairsByDepartment200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminInstitutionUpdateDepartmentRequest : AdminInstitutionUpdateDepartmentRequest =  // AdminInstitutionUpdateDepartmentRequest | 

launch(Dispatchers.IO) {
    val result : AdminInstitutionListDepartmentsByFaculty200ResponseInner = webService.adminInstitutionUpdateDepartment(id, adminInstitutionUpdateDepartmentRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionUpdateDepartmentRequest** | [**AdminInstitutionUpdateDepartmentRequest**](AdminInstitutionUpdateDepartmentRequest.md)|  | |

### Return type

[**AdminInstitutionListDepartmentsByFaculty200ResponseInner**](AdminInstitutionListDepartmentsByFaculty200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminInstitutionUpdateFacultyRequest : AdminInstitutionUpdateFacultyRequest =  // AdminInstitutionUpdateFacultyRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListFacultiesByUniversity200ResponseInner = webService.adminInstitutionUpdateFaculty(id, adminInstitutionUpdateFacultyRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionUpdateFacultyRequest** | [**AdminInstitutionUpdateFacultyRequest**](AdminInstitutionUpdateFacultyRequest.md)|  | |

### Return type

[**InstitutionListFacultiesByUniversity200ResponseInner**](InstitutionListFacultiesByUniversity200ResponseInner.md)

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
val webService = apiClient.createWebservice(InstitutionsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminInstitutionUpdateUniversityRequest : AdminInstitutionUpdateUniversityRequest =  // AdminInstitutionUpdateUniversityRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListUniversities200ResponseInner = webService.adminInstitutionUpdateUniversity(id, adminInstitutionUpdateUniversityRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminInstitutionUpdateUniversityRequest** | [**AdminInstitutionUpdateUniversityRequest**](AdminInstitutionUpdateUniversityRequest.md)|  | |

### Return type

[**InstitutionListUniversities200ResponseInner**](InstitutionListUniversities200ResponseInner.md)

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

