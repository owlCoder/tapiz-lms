# NotificationsApi

All URIs are relative to */api*

| Method | HTTP request | Description |
| ------------- | ------------- | ------------- |
| [**notificationGetPreferences**](NotificationsApi.md#notificationGetPreferences) | **GET** notifications/preferences |  |
| [**notificationGetSnooze**](NotificationsApi.md#notificationGetSnooze) | **GET** notifications/snooze |  |
| [**notificationList**](NotificationsApi.md#notificationList) | **GET** notifications |  |
| [**notificationMarkAllRead**](NotificationsApi.md#notificationMarkAllRead) | **POST** notifications/read-all |  |
| [**notificationMarkOneRead**](NotificationsApi.md#notificationMarkOneRead) | **PATCH** notifications/{id}/read |  |
| [**notificationSetSnooze**](NotificationsApi.md#notificationSetSnooze) | **PUT** notifications/snooze |  |
| [**notificationUnreadCount**](NotificationsApi.md#notificationUnreadCount) | **GET** notifications/unread-count |  |
| [**notificationUpdatePreferences**](NotificationsApi.md#notificationUpdatePreferences) | **PUT** notifications/preferences |  |





### Example
```kotlin
// Import classes:
//import rs.tapizlms.sdk.generated.*
//import rs.tapizlms.sdk.generated.infrastructure.*
//import rs.tapizlms.sdk.generated.models.*

val apiClient = ApiClient()
apiClient.setBearerToken("TOKEN")
val webService = apiClient.createWebservice(NotificationsApi::class.java)

launch(Dispatchers.IO) {
    val result : NotificationGetPreferences200Response = webService.notificationGetPreferences()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**NotificationGetPreferences200Response**](NotificationGetPreferences200Response.md)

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)

launch(Dispatchers.IO) {
    val result : NotificationGetSnooze200Response = webService.notificationGetSnooze()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**NotificationGetSnooze200Response**](NotificationGetSnooze200Response.md)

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)
val page : kotlin.Int = 56 // kotlin.Int | 
val limit : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationList200Response = webService.notificationList(page, limit)
}
```

### Parameters
| **page** | **kotlin.Int**|  | [optional] [default to 1] |
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **limit** | **kotlin.Int**|  | [optional] [default to 10] |

### Return type

[**NotificationList200Response**](NotificationList200Response.md)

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.notificationMarkAllRead()
}
```

### Parameters
This endpoint does not need any parameter.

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)
val id : kotlin.Int = 56 // kotlin.Int | 

launch(Dispatchers.IO) {
    val result : NotificationMarkAllRead200Response = webService.notificationMarkOneRead(id)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int**|  | |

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)
val notificationSetSnoozeRequest : NotificationSetSnoozeRequest =  // NotificationSetSnoozeRequest | 

launch(Dispatchers.IO) {
    val result : NotificationGetSnooze200Response = webService.notificationSetSnooze(notificationSetSnoozeRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **notificationSetSnoozeRequest** | [**NotificationSetSnoozeRequest**](NotificationSetSnoozeRequest.md)|  | |

### Return type

[**NotificationGetSnooze200Response**](NotificationGetSnooze200Response.md)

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)

launch(Dispatchers.IO) {
    val result : NotificationUnreadCount200Response = webService.notificationUnreadCount()
}
```

### Parameters
This endpoint does not need any parameter.

### Return type

[**NotificationUnreadCount200Response**](NotificationUnreadCount200Response.md)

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
val webService = apiClient.createWebservice(NotificationsApi::class.java)
val notificationUpdatePreferencesRequest : NotificationUpdatePreferencesRequest =  // NotificationUpdatePreferencesRequest | 

launch(Dispatchers.IO) {
    val result : NotificationGetPreferences200Response = webService.notificationUpdatePreferences(notificationUpdatePreferencesRequest)
}
```

### Parameters
| Name | Type | Description  | Notes |
| ------------- | ------------- | ------------- | ------------- |
| **notificationUpdatePreferencesRequest** | [**NotificationUpdatePreferencesRequest**](NotificationUpdatePreferencesRequest.md)|  | |

### Return type

[**NotificationGetPreferences200Response**](NotificationGetPreferences200Response.md)

### Authorization


Configure bearerAuth:
    ApiClient().setBearerToken("TOKEN")

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

