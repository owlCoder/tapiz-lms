# ContentLibraryApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**contentLibraryCollectionArchive**](#contentlibrarycollectionarchive) | **POST** /content-library/collections/{id}/archive | |
|[**contentLibraryCollectionCreate**](#contentlibrarycollectioncreate) | **POST** /content-library/collections | |
|[**contentLibraryCollectionGet**](#contentlibrarycollectionget) | **GET** /content-library/collections/{id} | |
|[**contentLibraryCollectionList**](#contentlibrarycollectionlist) | **GET** /content-library/collections | |
|[**contentLibraryCollectionPatch**](#contentlibrarycollectionpatch) | **PATCH** /content-library/collections/{id} | |
|[**contentLibraryCollectionPublish**](#contentlibrarycollectionpublish) | **POST** /content-library/collections/{id}/publish | |
|[**contentLibraryCollectionReferencesReplace**](#contentlibrarycollectionreferencesreplace) | **PUT** /content-library/collections/{id}/references | |
|[**contentLibraryReferenceList**](#contentlibraryreferencelist) | **GET** /content-library/references | |
|[**contentLibraryReferenceTaxonomyReplace**](#contentlibraryreferencetaxonomyreplace) | **PUT** /content-library/references/{contentType}/{contentId}/taxonomies | |
|[**contentLibraryTaxonomyArchive**](#contentlibrarytaxonomyarchive) | **POST** /content-library/taxonomy/{id}/archive | |
|[**contentLibraryTaxonomyCreate**](#contentlibrarytaxonomycreate) | **POST** /content-library/taxonomy | |
|[**contentLibraryTaxonomyList**](#contentlibrarytaxonomylist) | **GET** /content-library/taxonomy | |
|[**contentLibraryTaxonomyRename**](#contentlibrarytaxonomyrename) | **PATCH** /content-library/taxonomy/{id} | |

# **contentLibraryCollectionArchive**
> ContentLibraryCollectionList200ResponseInner contentLibraryCollectionArchive()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.contentLibraryCollectionArchive(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryCollectionList200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryCollectionCreate**
> ContentLibraryCollectionList200ResponseInner contentLibraryCollectionCreate(contentLibraryCollectionCreateRequest)


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration,
    ContentLibraryCollectionCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let contentLibraryCollectionCreateRequest: ContentLibraryCollectionCreateRequest; //

const { status, data } = await apiInstance.contentLibraryCollectionCreate(
    contentLibraryCollectionCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentLibraryCollectionCreateRequest** | **ContentLibraryCollectionCreateRequest**|  | |


### Return type

**ContentLibraryCollectionList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryCollectionGet**
> ContentLibraryCollectionList200ResponseInner contentLibraryCollectionGet()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.contentLibraryCollectionGet(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryCollectionList200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryCollectionList**
> Array<ContentLibraryCollectionList200ResponseInner> contentLibraryCollectionList()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let state: 'draft' | 'published' | 'archived'; // (optional) (default to undefined)
let scope: 'faculty' | 'subject'; // (optional) (default to undefined)
let contentType: 'document' | 'deck' | 'form' | 'material' | 'quiz' | 'practical_activity'; // (optional) (default to undefined)
let subjectId: number; // (optional) (default to undefined)
let taxonomyId: number; // (optional) (default to undefined)
let search: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.contentLibraryCollectionList(
    state,
    scope,
    contentType,
    subjectId,
    taxonomyId,
    search
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **state** | [**&#39;draft&#39; | &#39;published&#39; | &#39;archived&#39;**]**Array<&#39;draft&#39; &#124; &#39;published&#39; &#124; &#39;archived&#39;>** |  | (optional) defaults to undefined|
| **scope** | [**&#39;faculty&#39; | &#39;subject&#39;**]**Array<&#39;faculty&#39; &#124; &#39;subject&#39;>** |  | (optional) defaults to undefined|
| **contentType** | [**&#39;document&#39; | &#39;deck&#39; | &#39;form&#39; | &#39;material&#39; | &#39;quiz&#39; | &#39;practical_activity&#39;**]**Array<&#39;document&#39; &#124; &#39;deck&#39; &#124; &#39;form&#39; &#124; &#39;material&#39; &#124; &#39;quiz&#39; &#124; &#39;practical_activity&#39;>** |  | (optional) defaults to undefined|
| **subjectId** | [**number**] |  | (optional) defaults to undefined|
| **taxonomyId** | [**number**] |  | (optional) defaults to undefined|
| **search** | [**string**] |  | (optional) defaults to undefined|


### Return type

**Array<ContentLibraryCollectionList200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryCollectionPatch**
> ContentLibraryCollectionList200ResponseInner contentLibraryCollectionPatch(contentLibraryCollectionPatchRequest)


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration,
    ContentLibraryCollectionPatchRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)
let contentLibraryCollectionPatchRequest: ContentLibraryCollectionPatchRequest; //

const { status, data } = await apiInstance.contentLibraryCollectionPatch(
    id,
    contentLibraryCollectionPatchRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentLibraryCollectionPatchRequest** | **ContentLibraryCollectionPatchRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryCollectionList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryCollectionPublish**
> ContentLibraryCollectionList200ResponseInner contentLibraryCollectionPublish()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.contentLibraryCollectionPublish(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryCollectionList200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryCollectionReferencesReplace**
> ContentLibraryCollectionList200ResponseInner contentLibraryCollectionReferencesReplace(contentLibraryCollectionReferencesReplaceRequest)


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration,
    ContentLibraryCollectionReferencesReplaceRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)
let contentLibraryCollectionReferencesReplaceRequest: ContentLibraryCollectionReferencesReplaceRequest; //

const { status, data } = await apiInstance.contentLibraryCollectionReferencesReplace(
    id,
    contentLibraryCollectionReferencesReplaceRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentLibraryCollectionReferencesReplaceRequest** | **ContentLibraryCollectionReferencesReplaceRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryCollectionList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryReferenceList**
> Array<ContentLibraryReferenceList200ResponseInner> contentLibraryReferenceList()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let contentType: 'document' | 'deck' | 'form' | 'material' | 'quiz' | 'practical_activity'; // (optional) (default to undefined)
let contentId: number; // (optional) (default to undefined)
let subjectId: number; // (optional) (default to undefined)
let taxonomyId: number; // (optional) (default to undefined)
let search: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.contentLibraryReferenceList(
    contentType,
    contentId,
    subjectId,
    taxonomyId,
    search
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentType** | [**&#39;document&#39; | &#39;deck&#39; | &#39;form&#39; | &#39;material&#39; | &#39;quiz&#39; | &#39;practical_activity&#39;**]**Array<&#39;document&#39; &#124; &#39;deck&#39; &#124; &#39;form&#39; &#124; &#39;material&#39; &#124; &#39;quiz&#39; &#124; &#39;practical_activity&#39;>** |  | (optional) defaults to undefined|
| **contentId** | [**number**] |  | (optional) defaults to undefined|
| **subjectId** | [**number**] |  | (optional) defaults to undefined|
| **taxonomyId** | [**number**] |  | (optional) defaults to undefined|
| **search** | [**string**] |  | (optional) defaults to undefined|


### Return type

**Array<ContentLibraryReferenceList200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryReferenceTaxonomyReplace**
> ContentLibraryReferenceList200ResponseInner contentLibraryReferenceTaxonomyReplace(contentLibraryReferenceTaxonomyReplaceRequest)


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration,
    ContentLibraryReferenceTaxonomyReplaceRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let contentType: 'document' | 'deck' | 'form' | 'material' | 'quiz' | 'practical_activity'; // (default to undefined)
let contentId: number; // (default to undefined)
let contentLibraryReferenceTaxonomyReplaceRequest: ContentLibraryReferenceTaxonomyReplaceRequest; //

const { status, data } = await apiInstance.contentLibraryReferenceTaxonomyReplace(
    contentType,
    contentId,
    contentLibraryReferenceTaxonomyReplaceRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentLibraryReferenceTaxonomyReplaceRequest** | **ContentLibraryReferenceTaxonomyReplaceRequest**|  | |
| **contentType** | [**&#39;document&#39; | &#39;deck&#39; | &#39;form&#39; | &#39;material&#39; | &#39;quiz&#39; | &#39;practical_activity&#39;**]**Array<&#39;document&#39; &#124; &#39;deck&#39; &#124; &#39;form&#39; &#124; &#39;material&#39; &#124; &#39;quiz&#39; &#124; &#39;practical_activity&#39;>** |  | defaults to undefined|
| **contentId** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryReferenceList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryTaxonomyArchive**
> ContentLibraryTaxonomyList200ResponseInner contentLibraryTaxonomyArchive()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.contentLibraryTaxonomyArchive(
    id
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryTaxonomyList200ResponseInner**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryTaxonomyCreate**
> ContentLibraryTaxonomyList200ResponseInner contentLibraryTaxonomyCreate(contentLibraryTaxonomyCreateRequest)


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration,
    ContentLibraryTaxonomyCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let contentLibraryTaxonomyCreateRequest: ContentLibraryTaxonomyCreateRequest; //

const { status, data } = await apiInstance.contentLibraryTaxonomyCreate(
    contentLibraryTaxonomyCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentLibraryTaxonomyCreateRequest** | **ContentLibraryTaxonomyCreateRequest**|  | |


### Return type

**ContentLibraryTaxonomyList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryTaxonomyList**
> Array<ContentLibraryTaxonomyList200ResponseInner> contentLibraryTaxonomyList()


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let includeArchived: 'true' | 'false'; // (optional) (default to 'false')

const { status, data } = await apiInstance.contentLibraryTaxonomyList(
    includeArchived
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **includeArchived** | [**&#39;true&#39; | &#39;false&#39;**]**Array<&#39;true&#39; &#124; &#39;false&#39;>** |  | (optional) defaults to 'false'|


### Return type

**Array<ContentLibraryTaxonomyList200ResponseInner>**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **contentLibraryTaxonomyRename**
> ContentLibraryTaxonomyList200ResponseInner contentLibraryTaxonomyRename(contentLibraryTaxonomyRenameRequest)


### Example

```typescript
import {
    ContentLibraryApi,
    Configuration,
    ContentLibraryTaxonomyRenameRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new ContentLibraryApi(configuration);

let id: number; // (default to undefined)
let contentLibraryTaxonomyRenameRequest: ContentLibraryTaxonomyRenameRequest; //

const { status, data } = await apiInstance.contentLibraryTaxonomyRename(
    id,
    contentLibraryTaxonomyRenameRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **contentLibraryTaxonomyRenameRequest** | **ContentLibraryTaxonomyRenameRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**ContentLibraryTaxonomyList200ResponseInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

