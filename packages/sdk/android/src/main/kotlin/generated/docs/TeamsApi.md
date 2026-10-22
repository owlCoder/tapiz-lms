# TeamsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**teamAddMembersBulk**](TeamsApi.md#teamAddMembersBulk) | **POST** teams/{teamId}/members/bulk |  |
| [**teamCreate**](TeamsApi.md#teamCreate) | **POST** teams/subjects/{subjectId} |  |
| [**teamDelete**](TeamsApi.md#teamDelete) | **DELETE** teams/{teamId} |  |
| [**teamList**](TeamsApi.md#teamList) | **GET** teams/subjects/{subjectId} |  |
| [**teamMyTeam**](TeamsApi.md#teamMyTeam) | **GET** teams/subjects/{subjectId}/my |  |
| [**teamRemoveMember**](TeamsApi.md#teamRemoveMember) | **DELETE** teams/{teamId}/members/{studentId} |  |
| [**teamRename**](TeamsApi.md#teamRename) | **PATCH** teams/{teamId} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(TeamsApi::class.java)
val teamId : kotlin.Int = 56 // kotlin.Int | 
val teamAddMembersBulkRequest : TeamAddMembersBulkRequest =  // TeamAddMembersBulkRequest | 

launch(Dispatchers.IO) {
    val result : TeamAddMembersBulk200Response = webService.teamAddMembersBulk(teamId, teamAddMembersBulkRequest)
}
```

### Parameters
| **teamId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **teamAddMembersBulkRequest** | [**TeamAddMembersBulkRequest**](TeamAddMembersBulkRequest.md)|  | |

### Return type

[**TeamAddMembersBulk200Response**](TeamAddMembersBulk200Response.md)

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
val webService = apiClient.createWebservice(TeamsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 
val teamCreateRequest : TeamCreateRequest =  // TeamCreateRequest | 

launch(Dispatchers.IO) {
    val result : TeamList200ResponseInner = webService.teamCreate(subjectId, teamCreateRequest)
}
```

### Parameters
| **subjectId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **teamCreateRequest** | [**TeamCreateRequest**](TeamCreateRequest.md)|  | |

### Return type

[**TeamList200ResponseInner**](TeamList200ResponseInner.md)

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
val webService = apiClient.createWebservice(TeamsApi::class.java)
val teamId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.teamDelete(teamId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **teamId** | **kotlin.Int**|  | |

### Return type

[**NewsDelete200Response**](NewsDelete200Response.md)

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
val webService = apiClient.createWebservice(TeamsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<TeamList200ResponseInner> = webService.teamList(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;TeamList200ResponseInner&gt;**](TeamList200ResponseInner.md)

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
val webService = apiClient.createWebservice(TeamsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : TeamMyTeam200Response = webService.teamMyTeam(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**TeamMyTeam200Response**](TeamMyTeam200Response.md)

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
val webService = apiClient.createWebservice(TeamsApi::class.java)
val teamId : kotlin.Int = 56 // kotlin.Int | 
val studentId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : TeamList200ResponseInner = webService.teamRemoveMember(teamId, studentId)
}
```

### Parameters
| **teamId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **studentId** | **kotlin.Int**|  | |

### Return type

[**TeamList200ResponseInner**](TeamList200ResponseInner.md)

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
val webService = apiClient.createWebservice(TeamsApi::class.java)
val teamId : kotlin.Int = 56 // kotlin.Int | 
val teamRenameRequest : TeamRenameRequest =  // TeamRenameRequest | 

launch(Dispatchers.IO) {
    val result : TeamList200ResponseInner = webService.teamRename(teamId, teamRenameRequest)
}
```

### Parameters
| **teamId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **teamRenameRequest** | [**TeamRenameRequest**](TeamRenameRequest.md)|  | |

### Return type

[**TeamList200ResponseInner**](TeamList200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

