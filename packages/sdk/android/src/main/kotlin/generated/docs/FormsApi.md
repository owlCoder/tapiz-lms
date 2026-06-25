# FormsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**formGetMyResponse**](FormsApi.md#formGetMyResponse) | **GET** forms/{id}/my-response |  |
| [**formGetStudentView**](FormsApi.md#formGetStudentView) | **GET** forms/{id}/student-view |  |
| [**formListOpenForSubject**](FormsApi.md#formListOpenForSubject) | **GET** forms/subject/{subjectId}/open |  |
| [**formSubmitAuth**](FormsApi.md#formSubmitAuth) | **POST** forms/{id}/submit-auth |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(FormsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : FormGetMyResponse200Response = webService.formGetMyResponse(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**FormGetMyResponse200Response**](FormGetMyResponse200Response.md)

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
val webService = apiClient.createWebservice(FormsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : FormGetStudentView200Response = webService.formGetStudentView(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**FormGetStudentView200Response**](FormGetStudentView200Response.md)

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
val webService = apiClient.createWebservice(FormsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<FormListOpenForSubject200ResponseInner> = webService.formListOpenForSubject(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;FormListOpenForSubject200ResponseInner&gt;**](FormListOpenForSubject200ResponseInner.md)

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
val webService = apiClient.createWebservice(FormsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val formSubmitAuthRequest : FormSubmitAuthRequest =  // FormSubmitAuthRequest | 

launch(Dispatchers.IO) {
    val result : FormSubmitAuth201Response = webService.formSubmitAuth(id, formSubmitAuthRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **formSubmitAuthRequest** | [**FormSubmitAuthRequest**](FormSubmitAuthRequest.md)|  | |

### Return type

[**FormSubmitAuth201Response**](FormSubmitAuth201Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

