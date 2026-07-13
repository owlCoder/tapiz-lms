# LicenseAdminApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**licenseAdminActivate**](LicenseAdminApi.md#licenseAdminActivate) | **POST** admin/licenses/activate |  |
| [**licenseAdminDeactivate**](LicenseAdminApi.md#licenseAdminDeactivate) | **POST** admin/licenses/{id}/deactivate |  |
| [**licenseAdminDelete**](LicenseAdminApi.md#licenseAdminDelete) | **DELETE** admin/licenses/{id} |  |
| [**licenseAdminExtend**](LicenseAdminApi.md#licenseAdminExtend) | **POST** admin/licenses/{id}/extend |  |
| [**licenseAdminGet**](LicenseAdminApi.md#licenseAdminGet) | **GET** admin/licenses/{id} |  |
| [**licenseAdminIssue**](LicenseAdminApi.md#licenseAdminIssue) | **POST** admin/licenses |  |
| [**licenseAdminList**](LicenseAdminApi.md#licenseAdminList) | **GET** admin/licenses |  |
| [**licenseAdminReactivate**](LicenseAdminApi.md#licenseAdminReactivate) | **POST** admin/licenses/{id}/reactivate |  |
| [**licenseAdminRevoke**](LicenseAdminApi.md#licenseAdminRevoke) | **POST** admin/licenses/{id}/revoke |  |
| [**licenseAdminSend**](LicenseAdminApi.md#licenseAdminSend) | **POST** admin/licenses/{id}/send |  |
| [**licenseAdminUpgrade**](LicenseAdminApi.md#licenseAdminUpgrade) | **POST** admin/licenses/{id}/upgrade |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val licenseAdminActivateRequest : LicenseAdminActivateRequest =  // LicenseAdminActivateRequest | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminActivate(licenseAdminActivateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **licenseAdminActivateRequest** | [**LicenseAdminActivateRequest**](LicenseAdminActivateRequest.md)|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminDeactivate(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    webService.licenseAdminDelete(id)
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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val licenseAdminExtendRequest : LicenseAdminExtendRequest =  // LicenseAdminExtendRequest | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminExtend(id, licenseAdminExtendRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **licenseAdminExtendRequest** | [**LicenseAdminExtendRequest**](LicenseAdminExtendRequest.md)|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : LicenseAdminList200ResponseInner = webService.licenseAdminGet(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**LicenseAdminList200ResponseInner**](LicenseAdminList200ResponseInner.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val licenseAdminIssueRequest : LicenseAdminIssueRequest =  // LicenseAdminIssueRequest | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminIssue(licenseAdminIssueRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **licenseAdminIssueRequest** | [**LicenseAdminIssueRequest**](LicenseAdminIssueRequest.md)|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val status : kotlin.String = status_example // kotlin.String | 
val plan : kotlin.String = plan_example // kotlin.String | 
val isTrial : kotlin.Boolean = true // kotlin.Boolean | 
val search : kotlin.String = search_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<LicenseAdminList200ResponseInner> = webService.licenseAdminList(status, plan, isTrial, search)
}
```

### Parameters
| **status** | **kotlin.String**|  | [optional] [enum: unused, active, revoked, expired, deactivated] |
| **plan** | **kotlin.String**|  | [optional] [enum: starter, pro, institution] |
| **isTrial** | **kotlin.Boolean**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **search** | **kotlin.String**|  | [optional] |

### Return type

[**kotlin.collections.List&lt;LicenseAdminList200ResponseInner&gt;**](LicenseAdminList200ResponseInner.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminReactivate(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val licenseAdminRevokeRequest : LicenseAdminRevokeRequest =  // LicenseAdminRevokeRequest | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminRevoke(id, licenseAdminRevokeRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **licenseAdminRevokeRequest** | [**LicenseAdminRevokeRequest**](LicenseAdminRevokeRequest.md)|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val licenseAdminSendRequest : LicenseAdminSendRequest =  // LicenseAdminSendRequest | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminSend(id, licenseAdminSendRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **licenseAdminSendRequest** | [**LicenseAdminSendRequest**](LicenseAdminSendRequest.md)|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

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
val webService = apiClient.createWebservice(LicenseAdminApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val licenseAdminIssueRequest : LicenseAdminIssueRequest =  // LicenseAdminIssueRequest | 

launch(Dispatchers.IO) {
    val result : LicenseAdminIssue201Response = webService.licenseAdminUpgrade(id, licenseAdminIssueRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **licenseAdminIssueRequest** | [**LicenseAdminIssueRequest**](LicenseAdminIssueRequest.md)|  | |

### Return type

[**LicenseAdminIssue201Response**](LicenseAdminIssue201Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

