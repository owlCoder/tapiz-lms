# MailboxApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**mailboxCreateAccount**](#mailboxcreateaccount) | **POST** /mailbox/accounts | |
|[**mailboxDeleteAccount**](#mailboxdeleteaccount) | **DELETE** /mailbox/accounts/{id} | |
|[**mailboxDeleteMessage**](#mailboxdeletemessage) | **DELETE** /mailbox/messages/{uid} | |
|[**mailboxGetAttachment**](#mailboxgetattachment) | **GET** /mailbox/messages/{uid}/attachments/{index} | |
|[**mailboxGetMessageBody**](#mailboxgetmessagebody) | **GET** /mailbox/messages/{uid}/body | |
|[**mailboxListAccounts**](#mailboxlistaccounts) | **GET** /mailbox/accounts | |
|[**mailboxListFolders**](#mailboxlistfolders) | **GET** /mailbox/folders | |
|[**mailboxListMessages**](#mailboxlistmessages) | **GET** /mailbox/messages | |
|[**mailboxPresets**](#mailboxpresets) | **GET** /mailbox/presets | |
|[**mailboxSend**](#mailboxsend) | **POST** /mailbox/send | |
|[**mailboxSetFlags**](#mailboxsetflags) | **PATCH** /mailbox/messages/{uid}/flags | |
|[**mailboxSync**](#mailboxsync) | **POST** /mailbox/sync | |
|[**mailboxTestConnection**](#mailboxtestconnection) | **POST** /mailbox/accounts/test-connection | |

# **mailboxCreateAccount**
> MailboxCreateAccount201Response mailboxCreateAccount(mailboxCreateAccountRequest)


### Example

```typescript
import {
    MailboxApi,
    Configuration,
    MailboxCreateAccountRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let mailboxCreateAccountRequest: MailboxCreateAccountRequest; //

const { status, data } = await apiInstance.mailboxCreateAccount(
    mailboxCreateAccountRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **mailboxCreateAccountRequest** | **MailboxCreateAccountRequest**|  | |


### Return type

**MailboxCreateAccount201Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxDeleteAccount**
> mailboxDeleteAccount()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.mailboxDeleteAccount(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

void (empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | No content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxDeleteMessage**
> mailboxDeleteMessage()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let uid: number; // (default to undefined)
let accountId: number; // (default to undefined)
let folderId: number; // (default to undefined)
let permanent: boolean; // (optional) (default to false)

const { status, data } = await apiInstance.mailboxDeleteMessage(
    uid,
    accountId,
    folderId,
    permanent
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **uid** | [**number**] |  | defaults to undefined|
| **accountId** | [**number**] |  | defaults to undefined|
| **folderId** | [**number**] |  | defaults to undefined|
| **permanent** | [**boolean**] |  | (optional) defaults to false|


### Return type

void (empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**204** | No content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxGetAttachment**
> File mailboxGetAttachment()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let uid: number; // (default to undefined)
let index: number; // (default to undefined)
let accountId: number; // (default to undefined)
let folderId: number; // (default to undefined)

const { status, data } = await apiInstance.mailboxGetAttachment(
    uid,
    index,
    accountId,
    folderId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **uid** | [**number**] |  | defaults to undefined|
| **index** | [**number**] |  | defaults to undefined|
| **accountId** | [**number**] |  | defaults to undefined|
| **folderId** | [**number**] |  | defaults to undefined|


### Return type

**File**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/octet-stream, application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Binary content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxGetMessageBody**
> MailboxGetMessageBody200Response mailboxGetMessageBody()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let uid: number; // (default to undefined)
let accountId: number; // (default to undefined)
let folderId: number; // (default to undefined)

const { status, data } = await apiInstance.mailboxGetMessageBody(
    uid,
    accountId,
    folderId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **uid** | [**number**] |  | defaults to undefined|
| **accountId** | [**number**] |  | defaults to undefined|
| **folderId** | [**number**] |  | defaults to undefined|


### Return type

**MailboxGetMessageBody200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxListAccounts**
> MailboxListAccounts200Response mailboxListAccounts()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

const { status, data } = await apiInstance.mailboxListAccounts();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**MailboxListAccounts200Response**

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
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxListFolders**
> MailboxListFolders200Response mailboxListFolders()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let accountId: number; // (default to undefined)

const { status, data } = await apiInstance.mailboxListFolders(
    accountId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **accountId** | [**number**] |  | defaults to undefined|


### Return type

**MailboxListFolders200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxListMessages**
> MailboxListMessages200Response mailboxListMessages()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let accountId: number; // (default to undefined)
let folderId: number; // (default to undefined)
let page: number; // (optional) (default to 1)
let pageSize: number; // (optional) (default to 25)

const { status, data } = await apiInstance.mailboxListMessages(
    accountId,
    folderId,
    page,
    pageSize
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **accountId** | [**number**] |  | defaults to undefined|
| **folderId** | [**number**] |  | defaults to undefined|
| **page** | [**number**] |  | (optional) defaults to 1|
| **pageSize** | [**number**] |  | (optional) defaults to 25|


### Return type

**MailboxListMessages200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxPresets**
> MailboxPresets200Response mailboxPresets()


### Example

```typescript
import {
    MailboxApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

const { status, data } = await apiInstance.mailboxPresets();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**MailboxPresets200Response**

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
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxSend**
> MailboxSend200Response mailboxSend(mailboxSendRequest)


### Example

```typescript
import {
    MailboxApi,
    Configuration,
    MailboxSendRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let mailboxSendRequest: MailboxSendRequest; //

const { status, data } = await apiInstance.mailboxSend(
    mailboxSendRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **mailboxSendRequest** | **MailboxSendRequest**|  | |


### Return type

**MailboxSend200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxSetFlags**
> MailboxSetFlags200Response mailboxSetFlags(mailboxSetFlagsRequest)


### Example

```typescript
import {
    MailboxApi,
    Configuration,
    MailboxSetFlagsRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let uid: number; // (default to undefined)
let accountId: number; // (default to undefined)
let folderId: number; // (default to undefined)
let mailboxSetFlagsRequest: MailboxSetFlagsRequest; //

const { status, data } = await apiInstance.mailboxSetFlags(
    uid,
    accountId,
    folderId,
    mailboxSetFlagsRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **mailboxSetFlagsRequest** | **MailboxSetFlagsRequest**|  | |
| **uid** | [**number**] |  | defaults to undefined|
| **accountId** | [**number**] |  | defaults to undefined|
| **folderId** | [**number**] |  | defaults to undefined|


### Return type

**MailboxSetFlags200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxSync**
> MailboxSync200Response mailboxSync(mailboxSyncRequest)


### Example

```typescript
import {
    MailboxApi,
    Configuration,
    MailboxSyncRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let mailboxSyncRequest: MailboxSyncRequest; //

const { status, data } = await apiInstance.mailboxSync(
    mailboxSyncRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **mailboxSyncRequest** | **MailboxSyncRequest**|  | |


### Return type

**MailboxSync200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **mailboxTestConnection**
> MailboxTestConnection200Response mailboxTestConnection(mailboxTestConnectionRequest)


### Example

```typescript
import {
    MailboxApi,
    Configuration,
    MailboxTestConnectionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new MailboxApi(configuration);

let mailboxTestConnectionRequest: MailboxTestConnectionRequest; //

const { status, data } = await apiInstance.mailboxTestConnection(
    mailboxTestConnectionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **mailboxTestConnectionRequest** | **MailboxTestConnectionRequest**|  | |


### Return type

**MailboxTestConnection200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**502** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

