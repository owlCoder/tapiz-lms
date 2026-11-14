# AuthApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**authApproveStudent**](#authapprovestudent) | **PATCH** /auth/approve-student/{id} | |
|[**authApproveStudents**](#authapprovestudents) | **POST** /auth/approve-students | |
|[**authChangePassword**](#authchangepassword) | **POST** /auth/change-password | |
|[**authChangePasswordAssistant**](#authchangepasswordassistant) | **POST** /auth/change-password-assistant | |
|[**authConfirmPasswordReset**](#authconfirmpasswordreset) | **POST** /auth/confirm-password-reset | |
|[**authDeactivateAccount**](#authdeactivateaccount) | **POST** /auth/deactivate-account | |
|[**authDeactivateStudentAccount**](#authdeactivatestudentaccount) | **POST** /auth/deactivate-student-account | |
|[**authGetAdminProfile**](#authgetadminprofile) | **GET** /auth/admin-profile | |
|[**authGetAssistantEmailPreferences**](#authgetassistantemailpreferences) | **GET** /auth/assistant-email-preferences | |
|[**authGetAssistantProfile**](#authgetassistantprofile) | **GET** /auth/assistant-profile | |
|[**authGetAssistantSessionLock**](#authgetassistantsessionlock) | **GET** /auth/assistant-session-lock | |
|[**authGetStudentEmailPreferences**](#authgetstudentemailpreferences) | **GET** /auth/student-email-preferences | |
|[**authGetStudentProfile**](#authgetstudentprofile) | **GET** /auth/student-profile | |
|[**authListActiveSessions**](#authlistactivesessions) | **GET** /auth/sessions | |
|[**authLogin**](#authlogin) | **POST** /auth/login | |
|[**authRefresh**](#authrefresh) | **POST** /auth/refresh | |
|[**authRegister**](#authregister) | **POST** /auth/register | |
|[**authRequestPasswordReset**](#authrequestpasswordreset) | **POST** /auth/request-password-reset | |
|[**authResetStudentPassword**](#authresetstudentpassword) | **POST** /auth/reset-student-password | |
|[**authRevokeActiveSession**](#authrevokeactivesession) | **DELETE** /auth/sessions/{id} | |
|[**authRevokeOtherActiveSessions**](#authrevokeotheractivesessions) | **POST** /auth/sessions/revoke-others | |
|[**authSignInHistory**](#authsigninhistory) | **GET** /auth/sign-ins | |
|[**authToggle2fa**](#authtoggle2fa) | **POST** /auth/toggle-2fa | |
|[**authTwoFAStatus**](#authtwofastatus) | **GET** /auth/2fa-status | |
|[**authUnlockSession**](#authunlocksession) | **POST** /auth/unlock-session | |
|[**authUpdateAssistantEmailPreferences**](#authupdateassistantemailpreferences) | **PATCH** /auth/assistant-email-preferences | |
|[**authUpdateAssistantProfile**](#authupdateassistantprofile) | **PATCH** /auth/assistant-profile | |
|[**authUpdateAssistantSessionLock**](#authupdateassistantsessionlock) | **PATCH** /auth/assistant-session-lock | |
|[**authUpdateStudentEmailPreferences**](#authupdatestudentemailpreferences) | **PATCH** /auth/student-email-preferences | |
|[**authUpdateStudentProfile**](#authupdatestudentprofile) | **PATCH** /auth/student-profile | |
|[**authVerify2fa**](#authverify2fa) | **POST** /auth/verify-2fa | |
|[**webauthnDeleteCredential**](#webauthndeletecredential) | **DELETE** /auth/webauthn/credentials/{id} | |
|[**webauthnListCredentials**](#webauthnlistcredentials) | **GET** /auth/webauthn/credentials | |
|[**webauthnLoginBegin**](#webauthnloginbegin) | **POST** /auth/webauthn/login/begin | |
|[**webauthnLoginFinish**](#webauthnloginfinish) | **POST** /auth/webauthn/login/finish | |
|[**webauthnRegisterBegin**](#webauthnregisterbegin) | **POST** /auth/webauthn/register/begin | |
|[**webauthnRegisterFinish**](#webauthnregisterfinish) | **POST** /auth/webauthn/register/finish | |

# **authApproveStudent**
> AuthRegister201Response authApproveStudent()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.authApproveStudent(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authApproveStudents**
> AuthApproveStudents200Response authApproveStudents(authApproveStudentsRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthApproveStudentsRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authApproveStudentsRequest: AuthApproveStudentsRequest; //

const { status, data } = await apiInstance.authApproveStudents(
    authApproveStudentsRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authApproveStudentsRequest** | **AuthApproveStudentsRequest**|  | |


### Return type

**AuthApproveStudents200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authChangePassword**
> AuthRegister201Response authChangePassword(authChangePasswordRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthChangePasswordRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authChangePasswordRequest: AuthChangePasswordRequest; //

const { status, data } = await apiInstance.authChangePassword(
    authChangePasswordRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authChangePasswordRequest** | **AuthChangePasswordRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authChangePasswordAssistant**
> AuthRegister201Response authChangePasswordAssistant(authChangePasswordRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthChangePasswordRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authChangePasswordRequest: AuthChangePasswordRequest; //

const { status, data } = await apiInstance.authChangePasswordAssistant(
    authChangePasswordRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authChangePasswordRequest** | **AuthChangePasswordRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authConfirmPasswordReset**
> AuthRegister201Response authConfirmPasswordReset(authConfirmPasswordResetRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthConfirmPasswordResetRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authConfirmPasswordResetRequest: AuthConfirmPasswordResetRequest; //

const { status, data } = await apiInstance.authConfirmPasswordReset(
    authConfirmPasswordResetRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authConfirmPasswordResetRequest** | **AuthConfirmPasswordResetRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authDeactivateAccount**
> AuthRegister201Response authDeactivateAccount(authUnlockSessionRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUnlockSessionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUnlockSessionRequest: AuthUnlockSessionRequest; //

const { status, data } = await apiInstance.authDeactivateAccount(
    authUnlockSessionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUnlockSessionRequest** | **AuthUnlockSessionRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authDeactivateStudentAccount**
> AuthRegister201Response authDeactivateStudentAccount(authUnlockSessionRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUnlockSessionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUnlockSessionRequest: AuthUnlockSessionRequest; //

const { status, data } = await apiInstance.authDeactivateStudentAccount(
    authUnlockSessionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUnlockSessionRequest** | **AuthUnlockSessionRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authGetAdminProfile**
> AuthGetAdminProfile200Response authGetAdminProfile()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authGetAdminProfile();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthGetAdminProfile200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authGetAssistantEmailPreferences**
> AuthGetAssistantEmailPreferences200Response authGetAssistantEmailPreferences()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authGetAssistantEmailPreferences();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthGetAssistantEmailPreferences200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authGetAssistantProfile**
> AuthGetAssistantProfile200Response authGetAssistantProfile()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authGetAssistantProfile();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthGetAssistantProfile200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authGetAssistantSessionLock**
> AuthGetAssistantSessionLock200Response authGetAssistantSessionLock()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authGetAssistantSessionLock();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthGetAssistantSessionLock200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authGetStudentEmailPreferences**
> AuthGetStudentEmailPreferences200Response authGetStudentEmailPreferences()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authGetStudentEmailPreferences();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthGetStudentEmailPreferences200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authGetStudentProfile**
> AuthGetStudentProfile200Response authGetStudentProfile()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authGetStudentProfile();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthGetStudentProfile200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authListActiveSessions**
> Array<AuthListActiveSessions200ResponseInner> authListActiveSessions()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authListActiveSessions();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<AuthListActiveSessions200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authLogin**
> AuthLogin200Response authLogin(authLoginRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthLoginRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authLoginRequest: AuthLoginRequest; //

const { status, data } = await apiInstance.authLogin(
    authLoginRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authLoginRequest** | **AuthLoginRequest**|  | |


### Return type

**AuthLogin200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authRefresh**
> AuthLogin200Response authRefresh(authRefreshRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthRefreshRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authRefreshRequest: AuthRefreshRequest; //

const { status, data } = await apiInstance.authRefresh(
    authRefreshRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authRefreshRequest** | **AuthRefreshRequest**|  | |


### Return type

**AuthLogin200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authRegister**
> AuthRegister201Response authRegister(authRegisterRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthRegisterRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authRegisterRequest: AuthRegisterRequest; //

const { status, data } = await apiInstance.authRegister(
    authRegisterRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authRegisterRequest** | **AuthRegisterRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authRequestPasswordReset**
> AuthRegister201Response authRequestPasswordReset(authRequestPasswordResetRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthRequestPasswordResetRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authRequestPasswordResetRequest: AuthRequestPasswordResetRequest; //

const { status, data } = await apiInstance.authRequestPasswordReset(
    authRequestPasswordResetRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authRequestPasswordResetRequest** | **AuthRequestPasswordResetRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authResetStudentPassword**
> AuthResetStudentPassword200Response authResetStudentPassword(authResetStudentPasswordRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthResetStudentPasswordRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authResetStudentPasswordRequest: AuthResetStudentPasswordRequest; //

const { status, data } = await apiInstance.authResetStudentPassword(
    authResetStudentPasswordRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authResetStudentPasswordRequest** | **AuthResetStudentPasswordRequest**|  | |


### Return type

**AuthResetStudentPassword200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authRevokeActiveSession**
> AuthRegister201Response authRevokeActiveSession()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let id: string; // (default to undefined)

const { status, data } = await apiInstance.authRevokeActiveSession(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**string**] |  | defaults to undefined|


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authRevokeOtherActiveSessions**
> AuthRegister201Response authRevokeOtherActiveSessions()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authRevokeOtherActiveSessions();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authSignInHistory**
> Array<AuthSignInHistory200ResponseInner> authSignInHistory()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authSignInHistory();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<AuthSignInHistory200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authToggle2fa**
> AuthRegister201Response authToggle2fa(authToggle2faRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthToggle2faRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authToggle2faRequest: AuthToggle2faRequest; //

const { status, data } = await apiInstance.authToggle2fa(
    authToggle2faRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authToggle2faRequest** | **AuthToggle2faRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authTwoFAStatus**
> AuthTwoFAStatus200Response authTwoFAStatus()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.authTwoFAStatus();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**AuthTwoFAStatus200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authUnlockSession**
> AuthUnlockSession200Response authUnlockSession(authUnlockSessionRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUnlockSessionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUnlockSessionRequest: AuthUnlockSessionRequest; //

const { status, data } = await apiInstance.authUnlockSession(
    authUnlockSessionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUnlockSessionRequest** | **AuthUnlockSessionRequest**|  | |


### Return type

**AuthUnlockSession200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authUpdateAssistantEmailPreferences**
> AuthRegister201Response authUpdateAssistantEmailPreferences(authUpdateAssistantEmailPreferencesRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUpdateAssistantEmailPreferencesRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUpdateAssistantEmailPreferencesRequest: AuthUpdateAssistantEmailPreferencesRequest; //

const { status, data } = await apiInstance.authUpdateAssistantEmailPreferences(
    authUpdateAssistantEmailPreferencesRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUpdateAssistantEmailPreferencesRequest** | **AuthUpdateAssistantEmailPreferencesRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authUpdateAssistantProfile**
> AuthRegister201Response authUpdateAssistantProfile(authUpdateAssistantProfileRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUpdateAssistantProfileRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUpdateAssistantProfileRequest: AuthUpdateAssistantProfileRequest; //

const { status, data } = await apiInstance.authUpdateAssistantProfile(
    authUpdateAssistantProfileRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUpdateAssistantProfileRequest** | **AuthUpdateAssistantProfileRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authUpdateAssistantSessionLock**
> AuthRegister201Response authUpdateAssistantSessionLock(authUpdateAssistantSessionLockRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUpdateAssistantSessionLockRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUpdateAssistantSessionLockRequest: AuthUpdateAssistantSessionLockRequest; //

const { status, data } = await apiInstance.authUpdateAssistantSessionLock(
    authUpdateAssistantSessionLockRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUpdateAssistantSessionLockRequest** | **AuthUpdateAssistantSessionLockRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authUpdateStudentEmailPreferences**
> AuthRegister201Response authUpdateStudentEmailPreferences(authUpdateStudentEmailPreferencesRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUpdateStudentEmailPreferencesRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUpdateStudentEmailPreferencesRequest: AuthUpdateStudentEmailPreferencesRequest; //

const { status, data } = await apiInstance.authUpdateStudentEmailPreferences(
    authUpdateStudentEmailPreferencesRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUpdateStudentEmailPreferencesRequest** | **AuthUpdateStudentEmailPreferencesRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authUpdateStudentProfile**
> AuthRegister201Response authUpdateStudentProfile(authUpdateStudentProfileRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthUpdateStudentProfileRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authUpdateStudentProfileRequest: AuthUpdateStudentProfileRequest; //

const { status, data } = await apiInstance.authUpdateStudentProfile(
    authUpdateStudentProfileRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authUpdateStudentProfileRequest** | **AuthUpdateStudentProfileRequest**|  | |


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **authVerify2fa**
> AuthLogin200Response authVerify2fa(authVerify2faRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    AuthVerify2faRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let authVerify2faRequest: AuthVerify2faRequest; //

const { status, data } = await apiInstance.authVerify2fa(
    authVerify2faRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **authVerify2faRequest** | **AuthVerify2faRequest**|  | |


### Return type

**AuthLogin200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webauthnDeleteCredential**
> AuthRegister201Response webauthnDeleteCredential()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.webauthnDeleteCredential(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AuthRegister201Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webauthnListCredentials**
> Array<WebauthnListCredentials200ResponseInner> webauthnListCredentials()


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

const { status, data } = await apiInstance.webauthnListCredentials();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<WebauthnListCredentials200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webauthnLoginBegin**
> WebauthnRegisterBegin200Response webauthnLoginBegin(body)


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let body: object; //

const { status, data } = await apiInstance.webauthnLoginBegin(
    body
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **body** | **object**|  | |


### Return type

**WebauthnRegisterBegin200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webauthnLoginFinish**
> AuthLogin200Response webauthnLoginFinish(webauthnLoginFinishRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    WebauthnLoginFinishRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let webauthnLoginFinishRequest: WebauthnLoginFinishRequest; //

const { status, data } = await apiInstance.webauthnLoginFinish(
    webauthnLoginFinishRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **webauthnLoginFinishRequest** | **WebauthnLoginFinishRequest**|  | |


### Return type

**AuthLogin200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webauthnRegisterBegin**
> WebauthnRegisterBegin200Response webauthnRegisterBegin(body)


### Example

```typescript
import {
    AuthApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let body: object; //

const { status, data } = await apiInstance.webauthnRegisterBegin(
    body
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **body** | **object**|  | |


### Return type

**WebauthnRegisterBegin200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **webauthnRegisterFinish**
> WebauthnListCredentials200ResponseInner webauthnRegisterFinish(webauthnRegisterFinishRequest)


### Example

```typescript
import {
    AuthApi,
    Configuration,
    WebauthnRegisterFinishRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AuthApi(configuration);

let webauthnRegisterFinishRequest: WebauthnRegisterFinishRequest; //

const { status, data } = await apiInstance.webauthnRegisterFinish(
    webauthnRegisterFinishRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **webauthnRegisterFinishRequest** | **WebauthnRegisterFinishRequest**|  | |


### Return type

**WebauthnListCredentials200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

