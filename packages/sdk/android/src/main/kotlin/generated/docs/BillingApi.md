# BillingApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**billingAnalytics**](BillingApi.md#billingAnalytics) | **GET** admin/billing/analytics |  |
| [**billingCreateDraft**](BillingApi.md#billingCreateDraft) | **POST** admin/billing |  |
| [**billingGet**](BillingApi.md#billingGet) | **GET** admin/billing/{id} |  |
| [**billingIssue**](BillingApi.md#billingIssue) | **POST** admin/billing/{id}/issue |  |
| [**billingList**](BillingApi.md#billingList) | **GET** admin/billing |  |
| [**billingMarkPaid**](BillingApi.md#billingMarkPaid) | **POST** admin/billing/{id}/mark-paid |  |
| [**billingRegeneratePdf**](BillingApi.md#billingRegeneratePdf) | **POST** admin/billing/{id}/regenerate-pdf |  |
| [**billingUpdateDraft**](BillingApi.md#billingUpdateDraft) | **PUT** admin/billing/{id} |  |
| [**billingUsage**](BillingApi.md#billingUsage) | **GET** admin/billing/usage/{boundType}/{boundId} |  |
| [**billingUsageForecast**](BillingApi.md#billingUsageForecast) | **GET** admin/billing/usage/{boundType}/{boundId}/forecast |  |
| [**billingVoid**](BillingApi.md#billingVoid) | **POST** admin/billing/{id}/void |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(BillingApi::class.java)
val months : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : BillingAnalytics200Response = webService.billingAnalytics(months)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **months** | **kotlin.Int**|  | [optional] |

### Return type

[**BillingAnalytics200Response**](BillingAnalytics200Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val billingCreateDraftRequest : BillingCreateDraftRequest =  // BillingCreateDraftRequest | 

launch(Dispatchers.IO) {
    val result : BillingCreateDraft201Response = webService.billingCreateDraft(billingCreateDraftRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **billingCreateDraftRequest** | [**BillingCreateDraftRequest**](BillingCreateDraftRequest.md)|  | |

### Return type

[**BillingCreateDraft201Response**](BillingCreateDraft201Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : BillingGet200Response = webService.billingGet(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**BillingGet200Response**](BillingGet200Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : BillingCreateDraft201Response = webService.billingIssue(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**BillingCreateDraft201Response**](BillingCreateDraft201Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val status : kotlin.String = status_example // kotlin.String | 
val licenseId : kotlin.Int = 56 // kotlin.Int | 
val boundType : kotlin.String = boundType_example // kotlin.String | 
val boundId : kotlin.Int = 56 // kotlin.Int | 
val year : kotlin.Int = 56 // kotlin.Int | 
val search : kotlin.String = search_example // kotlin.String | 

launch(Dispatchers.IO) {
    val result : kotlin.collections.List<BillingList200ResponseInner> = webService.billingList(status, licenseId, boundType, boundId, year, search)
}
```

### Parameters
| **status** | **kotlin.String**|  | [optional] [enum: draft, issued, paid, void] |
| **licenseId** | **kotlin.Int**|  | [optional] |
| **boundType** | **kotlin.String**|  | [optional] [enum: faculty, university] |
| **boundId** | **kotlin.Int**|  | [optional] |
| **year** | **kotlin.Int**|  | [optional] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **search** | **kotlin.String**|  | [optional] |

### Return type

[**kotlin.collections.List&lt;BillingList200ResponseInner&gt;**](BillingList200ResponseInner.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val billingMarkPaidRequest : BillingMarkPaidRequest =  // BillingMarkPaidRequest | 

launch(Dispatchers.IO) {
    val result : BillingCreateDraft201Response = webService.billingMarkPaid(id, billingMarkPaidRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **billingMarkPaidRequest** | [**BillingMarkPaidRequest**](BillingMarkPaidRequest.md)|  | |

### Return type

[**BillingCreateDraft201Response**](BillingCreateDraft201Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : BillingList200ResponseInner = webService.billingRegeneratePdf(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

### Return type

[**BillingList200ResponseInner**](BillingList200ResponseInner.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val billingCreateDraftRequest : BillingCreateDraftRequest =  // BillingCreateDraftRequest | 

launch(Dispatchers.IO) {
    val result : BillingCreateDraft201Response = webService.billingUpdateDraft(id, billingCreateDraftRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **billingCreateDraftRequest** | [**BillingCreateDraftRequest**](BillingCreateDraftRequest.md)|  | |

### Return type

[**BillingCreateDraft201Response**](BillingCreateDraft201Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val boundType : kotlin.String = boundType_example // kotlin.String | 
val boundId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : BillingUsage200Response = webService.billingUsage(boundType, boundId)
}
```

### Parameters
| **boundType** | **kotlin.String**|  | [enum: faculty, university] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **boundId** | **kotlin.Int**|  | |

### Return type

[**BillingUsage200Response**](BillingUsage200Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val boundType : kotlin.String = boundType_example // kotlin.String | 
val boundId : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : BillingUsageForecast200Response = webService.billingUsageForecast(boundType, boundId)
}
```

### Parameters
| **boundType** | **kotlin.String**|  | [enum: faculty, university] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **boundId** | **kotlin.Int**|  | |

### Return type

[**BillingUsageForecast200Response**](BillingUsageForecast200Response.md)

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
val webService = apiClient.createWebservice(BillingApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 
val billingVoidRequest : BillingVoidRequest =  // BillingVoidRequest | 

launch(Dispatchers.IO) {
    val result : BillingCreateDraft201Response = webService.billingVoid(id, billingVoidRequest)
}
```

### Parameters
| **id** | **kotlin.Int**|  | |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **billingVoidRequest** | [**BillingVoidRequest**](BillingVoidRequest.md)|  | |

### Return type

[**BillingCreateDraft201Response**](BillingCreateDraft201Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

