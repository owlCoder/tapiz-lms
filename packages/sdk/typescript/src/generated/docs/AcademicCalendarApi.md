# AcademicCalendarApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**academicBlackoutCreate**](#academicblackoutcreate) | **POST** /academic-calendar/blackouts | |
|[**academicBlackoutDelete**](#academicblackoutdelete) | **DELETE** /academic-calendar/blackouts/{id} | |
|[**academicBlackoutPatch**](#academicblackoutpatch) | **PATCH** /academic-calendar/blackouts/{id} | |
|[**academicCalendarCategories**](#academiccalendarcategories) | **GET** /academic-calendar/categories | |
|[**academicCalendarCategoryCreate**](#academiccalendarcategorycreate) | **POST** /academic-calendar/categories | |
|[**academicCalendarCategoryDelete**](#academiccalendarcategorydelete) | **DELETE** /academic-calendar/categories/{key} | |
|[**academicCalendarCategoryPatch**](#academiccalendarcategorypatch) | **PATCH** /academic-calendar/categories/{key} | |
|[**academicCalendarCopy**](#academiccalendarcopy) | **POST** /academic-calendar/copy-template | |
|[**academicCalendarCsvExport**](#academiccalendarcsvexport) | **GET** /academic-calendar/export.csv | |
|[**academicCalendarCsvImport**](#academiccalendarcsvimport) | **POST** /academic-calendar/import.csv | |
|[**academicCalendarList**](#academiccalendarlist) | **GET** /academic-calendar | |
|[**academicCalendarPdfExport**](#academiccalendarpdfexport) | **GET** /academic-calendar/export.pdf | |
|[**academicPeriodCreate**](#academicperiodcreate) | **POST** /academic-calendar/periods | |
|[**academicPeriodDelete**](#academicperioddelete) | **DELETE** /academic-calendar/periods/{id} | |
|[**academicPeriodPatch**](#academicperiodpatch) | **PATCH** /academic-calendar/periods/{id} | |

# **academicBlackoutCreate**
> AcademicCalendarList200ResponseBlackoutsInner academicBlackoutCreate(academicBlackoutCreateRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicBlackoutCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let academicBlackoutCreateRequest: AcademicBlackoutCreateRequest; //

const { status, data } = await apiInstance.academicBlackoutCreate(
    academicBlackoutCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicBlackoutCreateRequest** | **AcademicBlackoutCreateRequest**|  | |


### Return type

**AcademicCalendarList200ResponseBlackoutsInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicBlackoutDelete**
> academicBlackoutDelete()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.academicBlackoutDelete(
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
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicBlackoutPatch**
> AcademicCalendarList200ResponseBlackoutsInner academicBlackoutPatch(academicBlackoutPatchRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicBlackoutPatchRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let id: number; // (default to undefined)
let academicBlackoutPatchRequest: AcademicBlackoutPatchRequest; //

const { status, data } = await apiInstance.academicBlackoutPatch(
    id,
    academicBlackoutPatchRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicBlackoutPatchRequest** | **AcademicBlackoutPatchRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AcademicCalendarList200ResponseBlackoutsInner**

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

# **academicCalendarCategories**
> Array<AcademicCalendarList200ResponseCategoriesInner> academicCalendarCategories()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let facultyId: number; // (default to undefined)

const { status, data } = await apiInstance.academicCalendarCategories(
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facultyId** | [**number**] |  | defaults to undefined|


### Return type

**Array<AcademicCalendarList200ResponseCategoriesInner>**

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

# **academicCalendarCategoryCreate**
> AcademicCalendarList200ResponseCategoriesInner academicCalendarCategoryCreate(academicCalendarCategoryCreateRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicCalendarCategoryCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let academicCalendarCategoryCreateRequest: AcademicCalendarCategoryCreateRequest; //

const { status, data } = await apiInstance.academicCalendarCategoryCreate(
    academicCalendarCategoryCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicCalendarCategoryCreateRequest** | **AcademicCalendarCategoryCreateRequest**|  | |


### Return type

**AcademicCalendarList200ResponseCategoriesInner**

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

# **academicCalendarCategoryDelete**
> academicCalendarCategoryDelete()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let key: string; // (default to undefined)
let facultyId: number; // (default to undefined)

const { status, data } = await apiInstance.academicCalendarCategoryDelete(
    key,
    facultyId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **key** | [**string**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | defaults to undefined|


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
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicCalendarCategoryPatch**
> AcademicCalendarList200ResponseCategoriesInner academicCalendarCategoryPatch(academicCalendarCategoryPatchRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicCalendarCategoryPatchRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let key: string; // (default to undefined)
let facultyId: number; // (default to undefined)
let academicCalendarCategoryPatchRequest: AcademicCalendarCategoryPatchRequest; //

const { status, data } = await apiInstance.academicCalendarCategoryPatch(
    key,
    facultyId,
    academicCalendarCategoryPatchRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicCalendarCategoryPatchRequest** | **AcademicCalendarCategoryPatchRequest**|  | |
| **key** | [**string**] |  | defaults to undefined|
| **facultyId** | [**number**] |  | defaults to undefined|


### Return type

**AcademicCalendarList200ResponseCategoriesInner**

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

# **academicCalendarCopy**
> AcademicCalendarList200Response academicCalendarCopy(academicCalendarCopyRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicCalendarCopyRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let academicCalendarCopyRequest: AcademicCalendarCopyRequest; //

const { status, data } = await apiInstance.academicCalendarCopy(
    academicCalendarCopyRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicCalendarCopyRequest** | **AcademicCalendarCopyRequest**|  | |


### Return type

**AcademicCalendarList200Response**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicCalendarCsvExport**
> File academicCalendarCsvExport()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let facultyId: number; // (default to undefined)
let academicYear: string; // (default to undefined)
let locale: 'sr' | 'sr-Cyrl' | 'en' | 'fr' | 'hu'; // (optional) (default to undefined)

const { status, data } = await apiInstance.academicCalendarCsvExport(
    facultyId,
    academicYear,
    locale
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facultyId** | [**number**] |  | defaults to undefined|
| **academicYear** | [**string**] |  | defaults to undefined|
| **locale** | [**&#39;sr&#39; | &#39;sr-Cyrl&#39; | &#39;en&#39; | &#39;fr&#39; | &#39;hu&#39;**]**Array<&#39;sr&#39; &#124; &#39;sr-Cyrl&#39; &#124; &#39;en&#39; &#124; &#39;fr&#39; &#124; &#39;hu&#39;>** |  | (optional) defaults to undefined|


### Return type

**File**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: text/csv; charset=utf-8, application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Binary content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicCalendarCsvImport**
> AcademicCalendarList200Response academicCalendarCsvImport(academicCalendarCsvImportRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicCalendarCsvImportRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let academicCalendarCsvImportRequest: AcademicCalendarCsvImportRequest; //

const { status, data } = await apiInstance.academicCalendarCsvImport(
    academicCalendarCsvImportRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicCalendarCsvImportRequest** | **AcademicCalendarCsvImportRequest**|  | |


### Return type

**AcademicCalendarList200Response**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicCalendarList**
> AcademicCalendarList200Response academicCalendarList()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let universityId: number; // (optional) (default to undefined)
let facultyId: number; // (optional) (default to undefined)
let startsAt: string; // (optional) (default to undefined)
let endsAt: string; // (optional) (default to undefined)
let academicYear: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.academicCalendarList(
    universityId,
    facultyId,
    startsAt,
    endsAt,
    academicYear
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **universityId** | [**number**] |  | (optional) defaults to undefined|
| **facultyId** | [**number**] |  | (optional) defaults to undefined|
| **startsAt** | [**string**] |  | (optional) defaults to undefined|
| **endsAt** | [**string**] |  | (optional) defaults to undefined|
| **academicYear** | [**string**] |  | (optional) defaults to undefined|


### Return type

**AcademicCalendarList200Response**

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

# **academicCalendarPdfExport**
> File academicCalendarPdfExport()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let facultyId: number; // (default to undefined)
let academicYear: string; // (default to undefined)
let locale: 'sr' | 'sr-Cyrl' | 'en' | 'fr' | 'hu'; // (optional) (default to undefined)

const { status, data } = await apiInstance.academicCalendarPdfExport(
    facultyId,
    academicYear,
    locale
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **facultyId** | [**number**] |  | defaults to undefined|
| **academicYear** | [**string**] |  | defaults to undefined|
| **locale** | [**&#39;sr&#39; | &#39;sr-Cyrl&#39; | &#39;en&#39; | &#39;fr&#39; | &#39;hu&#39;**]**Array<&#39;sr&#39; &#124; &#39;sr-Cyrl&#39; &#124; &#39;en&#39; &#124; &#39;fr&#39; &#124; &#39;hu&#39;>** |  | (optional) defaults to undefined|


### Return type

**File**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/pdf, application/json


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
|**200** | Binary content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicPeriodCreate**
> AcademicCalendarList200ResponsePeriodsInner academicPeriodCreate(academicPeriodCreateRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicPeriodCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let academicPeriodCreateRequest: AcademicPeriodCreateRequest; //

const { status, data } = await apiInstance.academicPeriodCreate(
    academicPeriodCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicPeriodCreateRequest** | **AcademicPeriodCreateRequest**|  | |


### Return type

**AcademicCalendarList200ResponsePeriodsInner**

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
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicPeriodDelete**
> academicPeriodDelete()


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let id: number; // (default to undefined)

const { status, data } = await apiInstance.academicPeriodDelete(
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
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **academicPeriodPatch**
> AcademicCalendarList200ResponsePeriodsInner academicPeriodPatch(academicPeriodPatchRequest)


### Example

```typescript
import {
    AcademicCalendarApi,
    Configuration,
    AcademicPeriodPatchRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AcademicCalendarApi(configuration);

let id: number; // (default to undefined)
let academicPeriodPatchRequest: AcademicPeriodPatchRequest; //

const { status, data } = await apiInstance.academicPeriodPatch(
    id,
    academicPeriodPatchRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **academicPeriodPatchRequest** | **AcademicPeriodPatchRequest**|  | |
| **id** | [**number**] |  | defaults to undefined|


### Return type

**AcademicCalendarList200ResponsePeriodsInner**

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

