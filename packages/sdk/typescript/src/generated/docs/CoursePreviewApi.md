# CoursePreviewApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**coursePreviewRun**](#coursepreviewrun) | **GET** /course-preview/subjects/{subjectId} | |
|[**coursePreviewViewers**](#coursepreviewviewers) | **GET** /course-preview/subjects/{subjectId}/viewers | |

# **coursePreviewRun**
> CoursePreviewRun200Response coursePreviewRun()


### Example

```typescript
import {
    CoursePreviewApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new CoursePreviewApi(configuration);

let subjectId: number; // (default to undefined)
let asOf: string; // (default to undefined)
let target: 'student' | 'group' | 'direction'; // (default to undefined)
let studentId: number; // (optional) (default to undefined)
let group: number; // (optional) (default to undefined)
let direction: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.coursePreviewRun(
    subjectId,
    asOf,
    target,
    studentId,
    group,
    direction
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|
| **asOf** | [**string**] |  | defaults to undefined|
| **target** | [**&#39;student&#39; | &#39;group&#39; | &#39;direction&#39;**]**Array<&#39;student&#39; &#124; &#39;group&#39; &#124; &#39;direction&#39;>** |  | defaults to undefined|
| **studentId** | [**number**] |  | (optional) defaults to undefined|
| **group** | [**number**] |  | (optional) defaults to undefined|
| **direction** | [**string**] |  | (optional) defaults to undefined|


### Return type

**CoursePreviewRun200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **coursePreviewViewers**
> CoursePreviewViewers200Response coursePreviewViewers()


### Example

```typescript
import {
    CoursePreviewApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new CoursePreviewApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.coursePreviewViewers(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**CoursePreviewViewers200Response**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

