# AuthApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**authChangePassword**](AuthApi.md#authChangePassword) | **POST** auth/change-password |  |
| [**authDeactivateStudentAccount**](AuthApi.md#authDeactivateStudentAccount) | **POST** auth/deactivate-student-account |  |
| [**authGetAdminProfile**](AuthApi.md#authGetAdminProfile) | **GET** auth/admin-profile |  |
| [**authGetStudentEmailPreferences**](AuthApi.md#authGetStudentEmailPreferences) | **GET** auth/student-email-preferences |  |
| [**authGetStudentProfile**](AuthApi.md#authGetStudentProfile) | **GET** auth/student-profile |  |
| [**authListActiveSessions**](AuthApi.md#authListActiveSessions) | **GET** auth/sessions |  |
| [**authLogin**](AuthApi.md#authLogin) | **POST** auth/login |  |
| [**authRefresh**](AuthApi.md#authRefresh) | **POST** auth/refresh |  |
| [**authRegister**](AuthApi.md#authRegister) | **POST** auth/register |  |
| [**authRequestPasswordReset**](AuthApi.md#authRequestPasswordReset) | **POST** auth/request-password-reset |  |
| [**authRevokeActiveSession**](AuthApi.md#authRevokeActiveSession) | **DELETE** auth/sessions/{id} |  |
| [**authRevokeOtherActiveSessions**](AuthApi.md#authRevokeOtherActiveSessions) | **POST** auth/sessions/revoke-others |  |
| [**authSignInHistory**](AuthApi.md#authSignInHistory) | **GET** auth/sign-ins |  |
| [**authToggle2fa**](AuthApi.md#authToggle2fa) | **POST** auth/toggle-2fa |  |
| [**authTwoFAStatus**](AuthApi.md#authTwoFAStatus) | **GET** auth/2fa-status |  |
| [**authUpdateStudentEmailPreferences**](AuthApi.md#authUpdateStudentEmailPreferences) | **PATCH** auth/student-email-preferences |  |
| [**authUpdateStudentProfile**](AuthApi.md#authUpdateStudentProfile) | **PATCH** auth/student-profile |  |
| [**authVerify2fa**](AuthApi.md#authVerify2fa) | **POST** auth/verify-2fa |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(AuthApi::class.java)
val authChangePasswordRequest : AuthChangePasswordRequest =  // AuthChangePasswordRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authChangePassword(authChangePasswordRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authChangePasswordRequest** | [**AuthChangePasswordRequest**](AuthChangePasswordRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authDeactivateStudentAccountRequest : AuthDeactivateStudentAccountRequest =  // AuthDeactivateStudentAccountRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authDeactivateStudentAccount(authDeactivateStudentAccountRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authDeactivateStudentAccountRequest** | [**AuthDeactivateStudentAccountRequest**](AuthDeactivateStudentAccountRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : AuthGetAdminProfile200Response = webService.authGetAdminProfile()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AuthGetAdminProfile200Response**](AuthGetAdminProfile200Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : AuthGetStudentEmailPreferences200Response = webService.authGetStudentEmailPreferences()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AuthGetStudentEmailPreferences200Response**](AuthGetStudentEmailPreferences200Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : AuthGetStudentProfile200Response = webService.authGetStudentProfile()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AuthGetStudentProfile200Response**](AuthGetStudentProfile200Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AuthListActiveSessions200ResponseInner> = webService.authListActiveSessions()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;AuthListActiveSessions200ResponseInner&gt;**](AuthListActiveSessions200ResponseInner.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authLoginRequest : AuthLoginRequest =  // AuthLoginRequest | 

launch(Dispatchers.IO) {
    val result : AuthLogin200Response = webService.authLogin(authLoginRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authLoginRequest** | [**AuthLoginRequest**](AuthLoginRequest.md)|  | |

### Return type

[**AuthLogin200Response**](AuthLogin200Response.md)

### Authorization

No authorization required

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authRefreshRequest : AuthRefreshRequest =  // AuthRefreshRequest | 

launch(Dispatchers.IO) {
    val result : AuthLogin200Response = webService.authRefresh(authRefreshRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authRefreshRequest** | [**AuthRefreshRequest**](AuthRefreshRequest.md)|  | |

### Return type

[**AuthLogin200Response**](AuthLogin200Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authRegisterRequest : AuthRegisterRequest =  // AuthRegisterRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authRegister(authRegisterRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authRegisterRequest** | [**AuthRegisterRequest**](AuthRegisterRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authRequestPasswordResetRequest : AuthRequestPasswordResetRequest =  // AuthRequestPasswordResetRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authRequestPasswordReset(authRequestPasswordResetRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authRequestPasswordResetRequest** | [**AuthRequestPasswordResetRequest**](AuthRequestPasswordResetRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

### Authorization

No authorization required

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val id : java.util.UUID = 38400000-8cf0-11bd-b23e-10b96e4ef00d // java.util.UUID | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authRevokeActiveSession(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **java.util.UUID**|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authRevokeOtherActiveSessions()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<AuthSignInHistory200ResponseInner> = webService.authSignInHistory()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;AuthSignInHistory200ResponseInner&gt;**](AuthSignInHistory200ResponseInner.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authToggle2faRequest : AuthToggle2faRequest =  // AuthToggle2faRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authToggle2fa(authToggle2faRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authToggle2faRequest** | [**AuthToggle2faRequest**](AuthToggle2faRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)

launch(Dispatchers.IO) {
    val result : AuthTwoFAStatus200Response = webService.authTwoFAStatus()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**AuthTwoFAStatus200Response**](AuthTwoFAStatus200Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authUpdateStudentEmailPreferencesRequest : AuthUpdateStudentEmailPreferencesRequest =  // AuthUpdateStudentEmailPreferencesRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authUpdateStudentEmailPreferences(authUpdateStudentEmailPreferencesRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authUpdateStudentEmailPreferencesRequest** | [**AuthUpdateStudentEmailPreferencesRequest**](AuthUpdateStudentEmailPreferencesRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authUpdateStudentProfileRequest : AuthUpdateStudentProfileRequest =  // AuthUpdateStudentProfileRequest | 

launch(Dispatchers.IO) {
    val result : AuthRegister201Response = webService.authUpdateStudentProfile(authUpdateStudentProfileRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authUpdateStudentProfileRequest** | [**AuthUpdateStudentProfileRequest**](AuthUpdateStudentProfileRequest.md)|  | |

### Return type

[**AuthRegister201Response**](AuthRegister201Response.md)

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
val webService = apiClient.createWebservice(AuthApi::class.java)
val authVerify2faRequest : AuthVerify2faRequest =  // AuthVerify2faRequest | 

launch(Dispatchers.IO) {
    val result : AuthLogin200Response = webService.authVerify2fa(authVerify2faRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **authVerify2faRequest** | [**AuthVerify2faRequest**](AuthVerify2faRequest.md)|  | |

### Return type

[**AuthLogin200Response**](AuthLogin200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

