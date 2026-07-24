# TimetableApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**timetableApproveChangeRequest**](#timetableapprovechangerequest) | **POST** /timetable/change-requests/{requestId}/approve | |
|[**timetableCreateEntry**](#timetablecreateentry) | **POST** /timetable/versions/{versionId}/entries | |
|[**timetableDeleteEntry**](#timetabledeleteentry) | **DELETE** /timetable/entries/{entryId} | |
|[**timetableDeleteVersion**](#timetabledeleteversion) | **DELETE** /timetable/versions/{versionId} | |
|[**timetableGenerateVersion**](#timetablegenerateversion) | **POST** /timetable/versions/generate | |
|[**timetableGetVersionHistory**](#timetablegetversionhistory) | **GET** /timetable/versions/{versionId}/history | |
|[**timetableGetVersionPdf**](#timetablegetversionpdf) | **GET** /timetable/versions/{versionId}/pdf | |
|[**timetableListEntries**](#timetablelistentries) | **GET** /timetable/versions/{versionId}/entries | |
|[**timetableListPendingChangeRequests**](#timetablelistpendingchangerequests) | **GET** /timetable/pending-change-requests | |
|[**timetableListVersions**](#timetablelistversions) | **GET** /timetable/versions | |
|[**timetableMyChangeRequests**](#timetablemychangerequests) | **GET** /timetable/my-change-requests | |
|[**timetableMyTimetable**](#timetablemytimetable) | **GET** /timetable/my-timetable | |
|[**timetablePublishVersion**](#timetablepublishversion) | **POST** /timetable/versions/{versionId}/publish | |
|[**timetableRejectChangeRequest**](#timetablerejectchangerequest) | **POST** /timetable/change-requests/{requestId}/reject | |
|[**timetableSubmitChangeRequest**](#timetablesubmitchangerequest) | **POST** /timetable/change-requests | |
|[**timetableUpdateEntry**](#timetableupdateentry) | **PATCH** /timetable/entries/{entryId} | |

# **timetableApproveChangeRequest**
> TimetableSubmitChangeRequest201Response timetableApproveChangeRequest(timetableApproveChangeRequestRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableApproveChangeRequestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let requestId: number; // (default to undefined)
let timetableApproveChangeRequestRequest: TimetableApproveChangeRequestRequest; //

const { status, data } = await apiInstance.timetableApproveChangeRequest(
    requestId,
    timetableApproveChangeRequestRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableApproveChangeRequestRequest** | **TimetableApproveChangeRequestRequest**|  | |
| **requestId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableSubmitChangeRequest201Response**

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
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableCreateEntry**
> TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner timetableCreateEntry(timetableCreateEntryRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableCreateEntryRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)
let timetableCreateEntryRequest: TimetableCreateEntryRequest; //

const { status, data } = await apiInstance.timetableCreateEntry(
    versionId,
    timetableCreateEntryRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableCreateEntryRequest** | **TimetableCreateEntryRequest**|  | |
| **versionId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**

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
|**404** | Error |  -  |
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableDeleteEntry**
> DraftDelete200Response timetableDeleteEntry()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let entryId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableDeleteEntry(
    entryId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **entryId** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableDeleteVersion**
> DraftDelete200Response timetableDeleteVersion()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableDeleteVersion(
    versionId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **versionId** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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

# **timetableGenerateVersion**
> TimetableListVersions200ResponseInner timetableGenerateVersion(timetableGenerateVersionRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableGenerateVersionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let timetableGenerateVersionRequest: TimetableGenerateVersionRequest; //

const { status, data } = await apiInstance.timetableGenerateVersion(
    timetableGenerateVersionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableGenerateVersionRequest** | **TimetableGenerateVersionRequest**|  | |


### Return type

**TimetableListVersions200ResponseInner**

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

# **timetableGetVersionHistory**
> Array<TimetableGetVersionHistory200ResponseInner> timetableGetVersionHistory()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableGetVersionHistory(
    versionId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **versionId** | [**number**] |  | defaults to undefined|


### Return type

**Array<TimetableGetVersionHistory200ResponseInner>**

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
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableGetVersionPdf**
> File timetableGetVersionPdf()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableGetVersionPdf(
    versionId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **versionId** | [**number**] |  | defaults to undefined|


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
|**200** | Binary content |  -  |
|**401** | Error |  -  |
|**403** | Error |  -  |
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableListEntries**
> Array<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner> timetableListEntries()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableListEntries(
    versionId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **versionId** | [**number**] |  | defaults to undefined|


### Return type

**Array<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner>**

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
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableListPendingChangeRequests**
> Array<TimetableSubmitChangeRequest201Response> timetableListPendingChangeRequests()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

const { status, data } = await apiInstance.timetableListPendingChangeRequests();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<TimetableSubmitChangeRequest201Response>**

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

# **timetableListVersions**
> Array<TimetableListVersions200ResponseInner> timetableListVersions()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

const { status, data } = await apiInstance.timetableListVersions();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<TimetableListVersions200ResponseInner>**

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

# **timetableMyChangeRequests**
> Array<TimetableSubmitChangeRequest201Response> timetableMyChangeRequests()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

const { status, data } = await apiInstance.timetableMyChangeRequests();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<TimetableSubmitChangeRequest201Response>**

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

# **timetableMyTimetable**
> Array<TimetableMyTimetable200ResponseInner> timetableMyTimetable()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let studyProgramId: number; // (default to undefined)
let semester: number; // (default to undefined)
let academicYear: string; // (default to undefined)

const { status, data } = await apiInstance.timetableMyTimetable(
    studyProgramId,
    semester,
    academicYear
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **studyProgramId** | [**number**] |  | defaults to undefined|
| **semester** | [**number**] |  | defaults to undefined|
| **academicYear** | [**string**] |  | defaults to undefined|


### Return type

**Array<TimetableMyTimetable200ResponseInner>**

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

# **timetablePublishVersion**
> TimetableListVersions200ResponseInner timetablePublishVersion()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)

const { status, data } = await apiInstance.timetablePublishVersion(
    versionId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **versionId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableListVersions200ResponseInner**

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
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableRejectChangeRequest**
> TimetableSubmitChangeRequest201Response timetableRejectChangeRequest(timetableApproveChangeRequestRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableApproveChangeRequestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let requestId: number; // (default to undefined)
let timetableApproveChangeRequestRequest: TimetableApproveChangeRequestRequest; //

const { status, data } = await apiInstance.timetableRejectChangeRequest(
    requestId,
    timetableApproveChangeRequestRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableApproveChangeRequestRequest** | **TimetableApproveChangeRequestRequest**|  | |
| **requestId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableSubmitChangeRequest201Response**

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
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableSubmitChangeRequest**
> TimetableSubmitChangeRequest201Response timetableSubmitChangeRequest(timetableSubmitChangeRequestRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableSubmitChangeRequestRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let timetableSubmitChangeRequestRequest: TimetableSubmitChangeRequestRequest; //

const { status, data } = await apiInstance.timetableSubmitChangeRequest(
    timetableSubmitChangeRequestRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableSubmitChangeRequestRequest** | **TimetableSubmitChangeRequestRequest**|  | |


### Return type

**TimetableSubmitChangeRequest201Response**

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
|**404** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableUpdateEntry**
> TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner timetableUpdateEntry(timetableUpdateEntryRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableUpdateEntryRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let entryId: number; // (default to undefined)
let timetableUpdateEntryRequest: TimetableUpdateEntryRequest; //

const { status, data } = await apiInstance.timetableUpdateEntry(
    entryId,
    timetableUpdateEntryRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableUpdateEntryRequest** | **TimetableUpdateEntryRequest**|  | |
| **entryId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**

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
|**409** | Error |  -  |
|**500** | Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

