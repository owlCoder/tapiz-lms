# LicenseApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**licenseCurrent**](LicenseApi.md#licenseCurrent) | **GET** licenses/current |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(LicenseApi::class.java)

launch(Dispatchers.IO) {
    val result : LicenseCurrent200Response = webService.licenseCurrent()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**LicenseCurrent200Response**](LicenseCurrent200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

