# AdminUserApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**adminUserActivateAssistant**](AdminUserApi.md#adminUserActivateAssistant) | **PATCH** admin/assistants/{id}/activate |  |
| [**adminUserActivateManager**](AdminUserApi.md#adminUserActivateManager) | **PATCH** admin/faculty-managers/{id}/activate |  |
| [**adminUserActivateStudent**](AdminUserApi.md#adminUserActivateStudent) | **PATCH** admin/students/{id}/activate |  |
| [**adminUserCreateManager**](AdminUserApi.md#adminUserCreateManager) | **POST** admin/faculty-managers |  |
| [**adminUserCreateUniversity**](AdminUserApi.md#adminUserCreateUniversity) | **POST** admin/universities |  |
| [**adminUserDeleteFacultyLogo**](AdminUserApi.md#adminUserDeleteFacultyLogo) | **DELETE** admin/faculties/{id}/logo |  |
| [**adminUserDeleteManager**](AdminUserApi.md#adminUserDeleteManager) | **DELETE** admin/faculty-managers/{id} |  |
| [**adminUserDeleteUniversity**](AdminUserApi.md#adminUserDeleteUniversity) | **DELETE** admin/universities/{id} |  |
| [**adminUserGetAssistant**](AdminUserApi.md#adminUserGetAssistant) | **GET** admin/assistants/{id} |  |
| [**adminUserGetManagersByFaculty**](AdminUserApi.md#adminUserGetManagersByFaculty) | **GET** admin/faculties/{facId}/managers |  |
| [**adminUserGetUniversity**](AdminUserApi.md#adminUserGetUniversity) | **GET** admin/universities/{id} |  |
| [**adminUserListAssistants**](AdminUserApi.md#adminUserListAssistants) | **GET** admin/assistants |  |
| [**adminUserListFaculties**](AdminUserApi.md#adminUserListFaculties) | **GET** admin/faculties |  |
| [**adminUserListManagers**](AdminUserApi.md#adminUserListManagers) | **GET** admin/faculty-managers |  |
| [**adminUserListStudents**](AdminUserApi.md#adminUserListStudents) | **GET** admin/students |  |
| [**adminUserListUniversities**](AdminUserApi.md#adminUserListUniversities) | **GET** admin/universities |  |
| [**adminUserResetManagerPassword**](AdminUserApi.md#adminUserResetManagerPassword) | **POST** admin/faculty-managers/{id}/reset-password |  |
| [**adminUserUpdateAssistantInstitution**](AdminUserApi.md#adminUserUpdateAssistantInstitution) | **PATCH** admin/assistants/{id}/institution |  |
| [**adminUserUpdateManager**](AdminUserApi.md#adminUserUpdateManager) | **PATCH** admin/faculty-managers/{id} |  |
| [**adminUserUpdateStudentFaculty**](AdminUserApi.md#adminUserUpdateStudentFaculty) | **PATCH** admin/students/{id}/faculty |  |
| [**adminUserUpdateUniversity**](AdminUserApi.md#adminUserUpdateUniversity) | **PATCH** admin/universities/{id} |  |
| [**adminUserUploadFacultyLogo**](AdminUserApi.md#adminUserUploadFacultyLogo) | **POST** admin/faculties/{id}/logo |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserActivateManagerRequest : AdminUserActivateManagerRequest =  // AdminUserActivateManagerRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserActivateAssistant(id, adminUserActivateManagerRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserActivateManagerRequest** | [**AdminUserActivateManagerRequest**](AdminUserActivateManagerRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserActivateManagerRequest : AdminUserActivateManagerRequest =  // AdminUserActivateManagerRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserActivateManager(id, adminUserActivateManagerRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserActivateManagerRequest** | [**AdminUserActivateManagerRequest**](AdminUserActivateManagerRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserActivateManagerRequest : AdminUserActivateManagerRequest =  // AdminUserActivateManagerRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserActivateStudent(id, adminUserActivateManagerRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserActivateManagerRequest** | [**AdminUserActivateManagerRequest**](AdminUserActivateManagerRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val adminUserCreateManagerRequest : AdminUserCreateManagerRequest =  // AdminUserCreateManagerRequest | 

launch(Dispatchers.IO) {
    val result : AdminUserListManagers200ResponseInner = webService.adminUserCreateManager(adminUserCreateManagerRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserCreateManagerRequest** | [**AdminUserCreateManagerRequest**](AdminUserCreateManagerRequest.md)|  | |

### Return type

[**AdminUserListManagers200ResponseInner**](AdminUserListManagers200ResponseInner.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val adminUserCreateUniversityRequest : AdminUserCreateUniversityRequest =  // AdminUserCreateUniversityRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListUniversities200ResponseInner = webService.adminUserCreateUniversity(adminUserCreateUniversityRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserCreateUniversityRequest** | [**AdminUserCreateUniversityRequest**](AdminUserCreateUniversityRequest.md)|  | |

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : InstitutionListFacultiesByUniversity200ResponseInner = webService.adminUserDeleteFacultyLogo(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**InstitutionListFacultiesByUniversity200ResponseInner**](InstitutionListFacultiesByUniversity200ResponseInner.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserDeleteManager(id)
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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserDeleteUniversity(id)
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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : AdminUserGetAssistant200Response = webService.adminUserGetAssistant(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**AdminUserGetAssistant200Response**](AdminUserGetAssistant200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val facId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AdminUserListManagers200ResponseInner> = webService.adminUserGetManagersByFaculty(facId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **facId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;AdminUserListManagers200ResponseInner&gt;**](AdminUserListManagers200ResponseInner.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : AdminUserGetUniversity200Response = webService.adminUserGetUniversity(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**AdminUserGetUniversity200Response**](AdminUserGetUniversity200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 
val search : kotlin.String = search_example // kotlin.String | 
val universityId : kotlin.Int = 56 // kotlin.Int | 
val facultyId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : AdminUserListAssistants200Response = webService.adminUserListAssistants(page, limit, search, universityId, facultyId)
}
```

### Parameters
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| **limit** | **kotlin.Int**|  | [optional] [default to 10] |
| **search** | **kotlin.String**|  | [optional] |
| **universityId** | **kotlin.Int**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **facultyId** | **kotlin.Int**|  | [optional] |

### Return type

[**AdminUserListAssistants200Response**](AdminUserListAssistants200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val universityId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<InstitutionListFacultiesByUniversity200ResponseInner> = webService.adminUserListFaculties(universityId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **universityId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;InstitutionListFacultiesByUniversity200ResponseInner&gt;**](InstitutionListFacultiesByUniversity200ResponseInner.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AdminUserListManagers200ResponseInner> = webService.adminUserListManagers()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;AdminUserListManagers200ResponseInner&gt;**](AdminUserListManagers200ResponseInner.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 
val search : kotlin.String = search_example // kotlin.String | 
val universityId : kotlin.Int = 56 // kotlin.Int | 
val facultyId : kotlin.Int = 56 // kotlin.Int | 
val smer : kotlin.String = smer_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : AdminUserListStudents200Response = webService.adminUserListStudents(page, limit, search, universityId, facultyId, smer)
}
```

### Parameters
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| **limit** | **kotlin.Int**|  | [optional] [default to 10] |
| **search** | **kotlin.String**|  | [optional] |
| **universityId** | **kotlin.Int**|  | [optional] |
| **facultyId** | **kotlin.Int**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **smer** | **kotlin.String**|  | [optional] |

### Return type

[**AdminUserListStudents200Response**](AdminUserListStudents200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<InstitutionListUniversities200ResponseInner> = webService.adminUserListUniversities()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;InstitutionListUniversities200ResponseInner&gt;**](InstitutionListUniversities200ResponseInner.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : AdminUserResetManagerPassword200Response = webService.adminUserResetManagerPassword(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**AdminUserResetManagerPassword200Response**](AdminUserResetManagerPassword200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserUpdateAssistantInstitutionRequest : AdminUserUpdateAssistantInstitutionRequest =  // AdminUserUpdateAssistantInstitutionRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserUpdateAssistantInstitution(id, adminUserUpdateAssistantInstitutionRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserUpdateAssistantInstitutionRequest** | [**AdminUserUpdateAssistantInstitutionRequest**](AdminUserUpdateAssistantInstitutionRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserUpdateManagerRequest : AdminUserUpdateManagerRequest =  // AdminUserUpdateManagerRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserUpdateManager(id, adminUserUpdateManagerRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserUpdateManagerRequest** | [**AdminUserUpdateManagerRequest**](AdminUserUpdateManagerRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserUpdateStudentFacultyRequest : AdminUserUpdateStudentFacultyRequest =  // AdminUserUpdateStudentFacultyRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.adminUserUpdateStudentFaculty(id, adminUserUpdateStudentFacultyRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserUpdateStudentFacultyRequest** | [**AdminUserUpdateStudentFacultyRequest**](AdminUserUpdateStudentFacultyRequest.md)|  | |

### Return type

[**NotificationMarkAllRead200Response**](NotificationMarkAllRead200Response.md)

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserUpdateUniversityRequest : AdminUserUpdateUniversityRequest =  // AdminUserUpdateUniversityRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListUniversities200ResponseInner = webService.adminUserUpdateUniversity(id, adminUserUpdateUniversityRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserUpdateUniversityRequest** | [**AdminUserUpdateUniversityRequest**](AdminUserUpdateUniversityRequest.md)|  | |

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
val webService = apiClient.createWebservice(AdminUserApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val adminUserUploadFacultyLogoRequest : AdminUserUploadFacultyLogoRequest =  // AdminUserUploadFacultyLogoRequest | 

launch(Dispatchers.IO) {
    val result : InstitutionListFacultiesByUniversity200ResponseInner = webService.adminUserUploadFacultyLogo(id, adminUserUploadFacultyLogoRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **adminUserUploadFacultyLogoRequest** | [**AdminUserUploadFacultyLogoRequest**](AdminUserUploadFacultyLogoRequest.md)|  | |

### Return type

[**InstitutionListFacultiesByUniversity200ResponseInner**](InstitutionListFacultiesByUniversity200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

