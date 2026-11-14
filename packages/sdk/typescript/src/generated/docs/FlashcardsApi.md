# FlashcardsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**flashcardCreate**](#flashcardcreate) | **POST** /flashcards/sets/{id}/cards | |
|[**flashcardDelete**](#flashcarddelete) | **DELETE** /flashcards/sets/{id}/cards/{cardId} | |
|[**flashcardList**](#flashcardlist) | **GET** /flashcards/sets/{id}/cards | |
|[**flashcardSetCreate**](#flashcardsetcreate) | **POST** /flashcards/sets | |
|[**flashcardSetDelete**](#flashcardsetdelete) | **DELETE** /flashcards/sets/{id} | |
|[**flashcardSetList**](#flashcardsetlist) | **GET** /flashcards/sets | |
|[**flashcardSetUpdate**](#flashcardsetupdate) | **PATCH** /flashcards/sets/{id} | |
|[**flashcardShareLinkCreate**](#flashcardsharelinkcreate) | **POST** /flashcards/sets/{id}/share | |
|[**flashcardShareLinkGet**](#flashcardsharelinkget) | **GET** /flashcards/sets/{id}/share | |
|[**flashcardShareLinkRevoke**](#flashcardsharelinkrevoke) | **DELETE** /flashcards/sets/{id}/share | |
|[**flashcardUpdate**](#flashcardupdate) | **PATCH** /flashcards/sets/{id}/cards/{cardId} | |
|[**publicFlashcardSetGet**](#publicflashcardsetget) | **GET** /public/flashcard-sets/{token} | |
|[**publishedFlashcardSetCards**](#publishedflashcardsetcards) | **GET** /published-flashcards/{id}/cards | |
|[**publishedFlashcardSetCreate**](#publishedflashcardsetcreate) | **POST** /published-flashcards/bank/{bankId} | |
|[**publishedFlashcardSetDelete**](#publishedflashcardsetdelete) | **DELETE** /published-flashcards/{id} | |
|[**publishedFlashcardSetList**](#publishedflashcardsetlist) | **GET** /published-flashcards/mine | |
|[**publishedFlashcardSetPublish**](#publishedflashcardsetpublish) | **PATCH** /published-flashcards/{id}/publish | |
|[**studentPublishedFlashcardCards**](#studentpublishedflashcardcards) | **GET** /published-flashcards/study/{id}/cards | |
|[**studentPublishedFlashcardSetList**](#studentpublishedflashcardsetlist) | **GET** /published-flashcards/subject/{subjectId} | |

# **flashcardCreate**
> FlashcardList200ResponseInner flashcardCreate(flashcardCreateRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    FlashcardCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)
let flashcardCreateRequest: FlashcardCreateRequest; //

const { status, data } = await apiInstance.flashcardCreate(
    id,
    flashcardCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **flashcardCreateRequest** | **FlashcardCreateRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**FlashcardList200ResponseInner**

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
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardDelete**
> AuthUnlockSession200Response flashcardDelete()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)
let cardId: number; // (default to undefined)

const { status, data } = await apiInstance.flashcardDelete(
    id,
    cardId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|
| **cardId** | [**number**] |  | defaults to undefined|


### Return type

**AuthUnlockSession200Response**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardList**
> Array<FlashcardList200ResponseInner> flashcardList()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.flashcardList(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**Array<FlashcardList200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardSetCreate**
> FlashcardSetList200ResponseInner flashcardSetCreate(flashcardSetCreateRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    FlashcardSetCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let flashcardSetCreateRequest: FlashcardSetCreateRequest; //

const { status, data } = await apiInstance.flashcardSetCreate(
    flashcardSetCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **flashcardSetCreateRequest** | **FlashcardSetCreateRequest**|  | |


### Return type

**FlashcardSetList200ResponseInner**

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
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardSetDelete**
> AuthUnlockSession200Response flashcardSetDelete()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.flashcardSetDelete(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AuthUnlockSession200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardSetList**
> Array<FlashcardSetList200ResponseInner> flashcardSetList()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

const { status, data } = await apiInstance.flashcardSetList();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<FlashcardSetList200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardSetUpdate**
> FlashcardSetList200ResponseInner flashcardSetUpdate(flashcardSetUpdateRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    FlashcardSetUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)
let flashcardSetUpdateRequest: FlashcardSetUpdateRequest; //

const { status, data } = await apiInstance.flashcardSetUpdate(
    id,
    flashcardSetUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **flashcardSetUpdateRequest** | **FlashcardSetUpdateRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**FlashcardSetList200ResponseInner**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardShareLinkCreate**
> MaterialCreatePublicToken201Response flashcardShareLinkCreate(materialCreatePublicTokenRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    MaterialCreatePublicTokenRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)
let materialCreatePublicTokenRequest: MaterialCreatePublicTokenRequest; //

const { status, data } = await apiInstance.flashcardShareLinkCreate(
    id,
    materialCreatePublicTokenRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **materialCreatePublicTokenRequest** | **MaterialCreatePublicTokenRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**MaterialCreatePublicToken201Response**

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
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardShareLinkGet**
> MaterialGetPublicToken200Response flashcardShareLinkGet()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.flashcardShareLinkGet(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**MaterialGetPublicToken200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardShareLinkRevoke**
> AuthUnlockSession200Response flashcardShareLinkRevoke()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.flashcardShareLinkRevoke(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AuthUnlockSession200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **flashcardUpdate**
> FlashcardList200ResponseInner flashcardUpdate(flashcardUpdateRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    FlashcardUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)
let cardId: number; // (default to undefined)
let flashcardUpdateRequest: FlashcardUpdateRequest; //

const { status, data } = await apiInstance.flashcardUpdate(
    id,
    cardId,
    flashcardUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **flashcardUpdateRequest** | **FlashcardUpdateRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|
| **cardId** | [**number**] |  | defaults to undefined|


### Return type

**FlashcardList200ResponseInner**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **publicFlashcardSetGet**
> PublicFlashcardSetGet200Response publicFlashcardSetGet()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let token: string; // (default to undefined)

const { status, data } = await apiInstance.publicFlashcardSetGet(
    token
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **token** | [**string**] |  | defaults to undefined|


### Return type

**PublicFlashcardSetGet200Response**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**410** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **publishedFlashcardSetCards**
> Array<StudentPublishedFlashcardCards200ResponseInner> publishedFlashcardSetCards()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.publishedFlashcardSetCards(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**Array<StudentPublishedFlashcardCards200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **publishedFlashcardSetCreate**
> PublishedFlashcardSetList200ResponseInner publishedFlashcardSetCreate(publishedFlashcardSetCreateRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    PublishedFlashcardSetCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let bankId: number; // (default to undefined)
let publishedFlashcardSetCreateRequest: PublishedFlashcardSetCreateRequest; //

const { status, data } = await apiInstance.publishedFlashcardSetCreate(
    bankId,
    publishedFlashcardSetCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **publishedFlashcardSetCreateRequest** | **PublishedFlashcardSetCreateRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**PublishedFlashcardSetList200ResponseInner**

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
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **publishedFlashcardSetDelete**
> AuthUnlockSession200Response publishedFlashcardSetDelete()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.publishedFlashcardSetDelete(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AuthUnlockSession200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **publishedFlashcardSetList**
> Array<PublishedFlashcardSetList200ResponseInner> publishedFlashcardSetList()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

const { status, data } = await apiInstance.publishedFlashcardSetList();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<PublishedFlashcardSetList200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **publishedFlashcardSetPublish**
> PublishedFlashcardSetList200ResponseInner publishedFlashcardSetPublish(publishedFlashcardSetPublishRequest)


### Example

```typescript
import {
    FlashcardsApi,
    Configuration,
    PublishedFlashcardSetPublishRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)
let publishedFlashcardSetPublishRequest: PublishedFlashcardSetPublishRequest; //

const { status, data } = await apiInstance.publishedFlashcardSetPublish(
    id,
    publishedFlashcardSetPublishRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **publishedFlashcardSetPublishRequest** | **PublishedFlashcardSetPublishRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**PublishedFlashcardSetList200ResponseInner**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **studentPublishedFlashcardCards**
> Array<StudentPublishedFlashcardCards200ResponseInner> studentPublishedFlashcardCards()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.studentPublishedFlashcardCards(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**Array<StudentPublishedFlashcardCards200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **studentPublishedFlashcardSetList**
> Array<StudentPublishedFlashcardSetList200ResponseInner> studentPublishedFlashcardSetList()


### Example

```typescript
import {
    FlashcardsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new FlashcardsApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.studentPublishedFlashcardSetList(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**Array<StudentPublishedFlashcardSetList200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

