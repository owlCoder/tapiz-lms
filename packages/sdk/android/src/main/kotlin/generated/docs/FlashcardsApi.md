# FlashcardsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**flashcardCreate**](FlashcardsApi.md#flashcardCreate) | **POST** flashcards/sets/{id}/cards |  |
| [**flashcardDelete**](FlashcardsApi.md#flashcardDelete) | **DELETE** flashcards/sets/{id}/cards/{cardId} |  |
| [**flashcardList**](FlashcardsApi.md#flashcardList) | **GET** flashcards/sets/{id}/cards |  |
| [**flashcardSetCreate**](FlashcardsApi.md#flashcardSetCreate) | **POST** flashcards/sets |  |
| [**flashcardSetDelete**](FlashcardsApi.md#flashcardSetDelete) | **DELETE** flashcards/sets/{id} |  |
| [**flashcardSetList**](FlashcardsApi.md#flashcardSetList) | **GET** flashcards/sets |  |
| [**flashcardSetUpdate**](FlashcardsApi.md#flashcardSetUpdate) | **PATCH** flashcards/sets/{id} |  |
| [**flashcardShareLinkCreate**](FlashcardsApi.md#flashcardShareLinkCreate) | **POST** flashcards/sets/{id}/share |  |
| [**flashcardShareLinkGet**](FlashcardsApi.md#flashcardShareLinkGet) | **GET** flashcards/sets/{id}/share |  |
| [**flashcardShareLinkRevoke**](FlashcardsApi.md#flashcardShareLinkRevoke) | **DELETE** flashcards/sets/{id}/share |  |
| [**flashcardUpdate**](FlashcardsApi.md#flashcardUpdate) | **PATCH** flashcards/sets/{id}/cards/{cardId} |  |
| [**studentPublishedFlashcardCards**](FlashcardsApi.md#studentPublishedFlashcardCards) | **GET** published-flashcards/study/{id}/cards |  |
| [**studentPublishedFlashcardSetList**](FlashcardsApi.md#studentPublishedFlashcardSetList) | **GET** published-flashcards/subject/{subjectId} |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val flashcardCreateRequest : FlashcardCreateRequest =  // FlashcardCreateRequest | 

launch(Dispatchers.IO) {
    val result : FlashcardList200ResponseInner = webService.flashcardCreate(id, flashcardCreateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **flashcardCreateRequest** | [**FlashcardCreateRequest**](FlashcardCreateRequest.md)|  | |

### Return type

[**FlashcardList200ResponseInner**](FlashcardList200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val cardId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.flashcardDelete(id, cardId)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **cardId** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<FlashcardList200ResponseInner> = webService.flashcardList(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;FlashcardList200ResponseInner&gt;**](FlashcardList200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val flashcardSetCreateRequest : FlashcardSetCreateRequest =  // FlashcardSetCreateRequest | 

launch(Dispatchers.IO) {
    val result : FlashcardSetList200ResponseInner = webService.flashcardSetCreate(flashcardSetCreateRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **flashcardSetCreateRequest** | [**FlashcardSetCreateRequest**](FlashcardSetCreateRequest.md)|  | |

### Return type

[**FlashcardSetList200ResponseInner**](FlashcardSetList200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.flashcardSetDelete(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<FlashcardSetList200ResponseInner> = webService.flashcardSetList()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**kotlin.collections.List&lt;FlashcardSetList200ResponseInner&gt;**](FlashcardSetList200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val flashcardSetUpdateRequest : FlashcardSetUpdateRequest =  // FlashcardSetUpdateRequest | 

launch(Dispatchers.IO) {
    val result : FlashcardSetList200ResponseInner = webService.flashcardSetUpdate(id, flashcardSetUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **flashcardSetUpdateRequest** | [**FlashcardSetUpdateRequest**](FlashcardSetUpdateRequest.md)|  | |

### Return type

[**FlashcardSetList200ResponseInner**](FlashcardSetList200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val flashcardShareLinkCreateRequest : FlashcardShareLinkCreateRequest =  // FlashcardShareLinkCreateRequest | 

launch(Dispatchers.IO) {
    val result : FlashcardShareLinkCreate201Response = webService.flashcardShareLinkCreate(id, flashcardShareLinkCreateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **flashcardShareLinkCreateRequest** | [**FlashcardShareLinkCreateRequest**](FlashcardShareLinkCreateRequest.md)|  | |

### Return type

[**FlashcardShareLinkCreate201Response**](FlashcardShareLinkCreate201Response.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : FlashcardShareLinkGet200Response = webService.flashcardShareLinkGet(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**FlashcardShareLinkGet200Response**](FlashcardShareLinkGet200Response.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NewsDelete200Response = webService.flashcardShareLinkRevoke(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val cardId : kotlin.Int = 56 // kotlin.Int | 
val flashcardUpdateRequest : FlashcardUpdateRequest =  // FlashcardUpdateRequest | 

launch(Dispatchers.IO) {
    val result : FlashcardList200ResponseInner = webService.flashcardUpdate(id, cardId, flashcardUpdateRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| **cardId** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **flashcardUpdateRequest** | [**FlashcardUpdateRequest**](FlashcardUpdateRequest.md)|  | |

### Return type

[**FlashcardList200ResponseInner**](FlashcardList200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<StudentPublishedFlashcardCards200ResponseInner> = webService.studentPublishedFlashcardCards(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;StudentPublishedFlashcardCards200ResponseInner&gt;**](StudentPublishedFlashcardCards200ResponseInner.md)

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
val webService = apiClient.createWebservice(FlashcardsApi::class.java)
val subjectId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<StudentPublishedFlashcardSetList200ResponseInner> = webService.studentPublishedFlashcardSetList(subjectId)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **subjectId** | **kotlin.Int**|  | |

### Return type

[**kotlin.collections.List&lt;StudentPublishedFlashcardSetList200ResponseInner&gt;**](StudentPublishedFlashcardSetList200ResponseInner.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

