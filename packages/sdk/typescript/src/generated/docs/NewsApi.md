# NewsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**newsCreate**](#newscreate) | **POST** /news/ | |
|[**newsDelete**](#newsdelete) | **DELETE** /news/{id} | |
|[**newsListAll**](#newslistall) | **GET** /news/ | |
|[**newsListPublic**](#newslistpublic) | **GET** /news/public | |
|[**newsUpdate**](#newsupdate) | **PATCH** /news/{id} | |

# **newsCreate**
> NewsListPublic200ResponseInner newsCreate(newsCreateRequest)


### Example

```typescript
import {
    NewsApi,
    Configuration,
    NewsCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new NewsApi(configuration);

let newsCreateRequest: NewsCreateRequest; //

const { status, data } = await apiInstance.newsCreate(
    newsCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **newsCreateRequest** | **NewsCreateRequest**|  | |


### Return type

**NewsListPublic200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**201** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **newsDelete**
> NewsDelete200Response newsDelete()


### Example

```typescript
import {
    NewsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new NewsApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.newsDelete(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**NewsDelete200Response**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **newsListAll**
> Array<NewsListPublic200ResponseInner> newsListAll()


### Example

```typescript
import {
    NewsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new NewsApi(configuration);

const { status, data } = await apiInstance.newsListAll();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<NewsListPublic200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **newsListPublic**
> Array<NewsListPublic200ResponseInner> newsListPublic()


### Example

```typescript
import {
    NewsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new NewsApi(configuration);

const { status, data } = await apiInstance.newsListPublic();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<NewsListPublic200ResponseInner>**

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **newsUpdate**
> NewsListPublic200ResponseInner newsUpdate(newsUpdateRequest)


### Example

```typescript
import {
    NewsApi,
    Configuration,
    NewsUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new NewsApi(configuration);

let id: number; // (default to undefined)
let newsUpdateRequest: NewsUpdateRequest; //

const { status, data } = await apiInstance.newsUpdate(
    id,
    newsUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **newsUpdateRequest** | **NewsUpdateRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**NewsListPublic200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  -  |
|**400** | Error |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

