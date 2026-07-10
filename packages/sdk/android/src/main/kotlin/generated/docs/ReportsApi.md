# ReportsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**reportMonthly**](ReportsApi.md#reportMonthly) | **GET** reports/monthly |  |
| [**reportWeekly**](ReportsApi.md#reportWeekly) | **GET** reports/weekly |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(ReportsApi::class.java)

launch(Dispatchers.IO) {
    val result : ReportMonthly200Response = webService.reportMonthly()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ReportMonthly200Response**](ReportMonthly200Response.md)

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
val webService = apiClient.createWebservice(ReportsApi::class.java)

launch(Dispatchers.IO) {
    val result : ReportWeekly200Response = webService.reportWeekly()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**ReportWeekly200Response**](ReportWeekly200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

