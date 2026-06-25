# MaterialsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**materialGetAttachmentDownloadUrl**](MaterialsApi.md#materialGetAttachmentDownloadUrl) | **GET** materials/attachments/{attachmentId}/download |  |
| [**materialGetBySubjectGrouped**](MaterialsApi.md#materialGetBySubjectGrouped) | **GET** materials/subject/{subjectId}/grouped |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val attachmentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostAttachmentDownload200Response = webService.materialGetAttachmentDownloadUrl(attachmentId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **attachmentId** | **kotlin.Int**|  | |

### Return type

[**PostAttachmentDownload200Response**](PostAttachmentDownload200Response.md)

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
val webService = apiClient.createWebservice(MaterialsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<MaterialGetBySubjectGrouped200ResponseInner> = webService.materialGetBySubjectGrouped(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;MaterialGetBySubjectGrouped200ResponseInner&gt;**](MaterialGetBySubjectGrouped200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

