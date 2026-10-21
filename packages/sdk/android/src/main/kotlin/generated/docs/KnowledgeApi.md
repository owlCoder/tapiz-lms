# KnowledgeApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**knowledgeGradingQueue**](KnowledgeApi.md#knowledgeGradingQueue) | **GET** knowledge/practical/grading-queue |  |
| [**knowledgeMySubmission**](KnowledgeApi.md#knowledgeMySubmission) | **GET** knowledge/practical/{activityId}/my-submission |  |
| [**knowledgePracticalAttachmentDownload**](KnowledgeApi.md#knowledgePracticalAttachmentDownload) | **GET** knowledge/practical/attachments/{attachmentId}/download |  |
| [**knowledgePracticalBySubject**](KnowledgeApi.md#knowledgePracticalBySubject) | **GET** knowledge/practical/subject/{subjectId} |  |
| [**knowledgePracticalDetail**](KnowledgeApi.md#knowledgePracticalDetail) | **GET** knowledge/practical/{activityId} |  |
| [**knowledgeSubmissionFileDelete**](KnowledgeApi.md#knowledgeSubmissionFileDelete) | **DELETE** knowledge/practical/{activityId}/submit/{fileId} |  |
| [**knowledgeSubmissionFileDownload**](KnowledgeApi.md#knowledgeSubmissionFileDownload) | **GET** knowledge/practical/submission-files/{fileId}/download |  |
| [**knowledgeSubmissionGrade**](KnowledgeApi.md#knowledgeSubmissionGrade) | **PATCH** knowledge/practical/submissions/{submissionId}/grade |  |
| [**knowledgeSubmissionsList**](KnowledgeApi.md#knowledgeSubmissionsList) | **GET** knowledge/practical/{activityId}/submissions |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(KnowledgeApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<KnowledgeGradingQueue200ResponseInner> = webService.knowledgeGradingQueue()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;KnowledgeGradingQueue200ResponseInner&gt;**](KnowledgeGradingQueue200ResponseInner.md)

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val activityId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : KnowledgeMySubmission200Response = webService.knowledgeMySubmission(activityId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **activityId** | **kotlin.Int**|  | |

### Return type

[**KnowledgeMySubmission200Response**](KnowledgeMySubmission200Response.md)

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val attachmentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostAttachmentDownload200Response = webService.knowledgePracticalAttachmentDownload(attachmentId)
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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<KnowledgePracticalBySubject200ResponseInner> = webService.knowledgePracticalBySubject(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;KnowledgePracticalBySubject200ResponseInner&gt;**](KnowledgePracticalBySubject200ResponseInner.md)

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val activityId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : KnowledgePracticalDetail200Response = webService.knowledgePracticalDetail(activityId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **activityId** | **kotlin.Int**|  | |

### Return type

[**KnowledgePracticalDetail200Response**](KnowledgePracticalDetail200Response.md)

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val activityId : kotlin.Int = 56 // kotlin.Int | 
val fileId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.knowledgeSubmissionFileDelete(activityId, fileId)
}
```

### Parameters
| **activityId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **fileId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val fileId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : PostAttachmentDownload200Response = webService.knowledgeSubmissionFileDownload(fileId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **fileId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val submissionId : kotlin.Int = 56 // kotlin.Int | 
val knowledgeSubmissionGradeRequest : KnowledgeSubmissionGradeRequest =  // KnowledgeSubmissionGradeRequest | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.knowledgeSubmissionGrade(submissionId, knowledgeSubmissionGradeRequest)
}
```

### Parameters
| **submissionId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **knowledgeSubmissionGradeRequest** | [**KnowledgeSubmissionGradeRequest**](KnowledgeSubmissionGradeRequest.md)|  | |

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
val webService = apiClient.createWebservice(KnowledgeApi::class.java)
val activityId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<KnowledgeSubmissionsList200ResponseInner> = webService.knowledgeSubmissionsList(activityId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **activityId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;KnowledgeSubmissionsList200ResponseInner&gt;**](KnowledgeSubmissionsList200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

