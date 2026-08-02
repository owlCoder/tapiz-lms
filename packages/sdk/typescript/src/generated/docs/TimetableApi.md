# TimetableApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**timetableApproveChangeRequest**](#timetableapprovechangerequest) | **POST** /timetable/change-requests/{requestId}/approve | |
|[**timetableCheckEntryConflicts**](#timetablecheckentryconflicts) | **GET** /timetable/entries/{entryId}/conflicts | |
|[**timetableCreateEntry**](#timetablecreateentry) | **POST** /timetable/versions/{versionId}/entries | |
|[**timetableCreateRoomAvailability**](#timetablecreateroomavailability) | **POST** /timetable/room-availability | |
|[**timetableCreateStudentGroup**](#timetablecreatestudentgroup) | **POST** /timetable/student-groups | |
|[**timetableCreateTeacherAvailability**](#timetablecreateteacheravailability) | **POST** /timetable/teacher-availability | |
|[**timetableDeleteEntry**](#timetabledeleteentry) | **DELETE** /timetable/entries/{entryId} | |
|[**timetableDeleteRoomAvailability**](#timetabledeleteroomavailability) | **DELETE** /timetable/room-availability/{roomId}/{availabilityId} | |
|[**timetableDeleteStudentGroup**](#timetabledeletestudentgroup) | **DELETE** /timetable/student-groups/{groupId} | |
|[**timetableDeleteTeacherAvailability**](#timetabledeleteteacheravailability) | **DELETE** /timetable/teacher-availability/{assistantId}/{availabilityId} | |
|[**timetableDeleteVersion**](#timetabledeleteversion) | **DELETE** /timetable/versions/{versionId} | |
|[**timetableGenerateFacultySchedule**](#timetablegeneratefacultyschedule) | **POST** /timetable/faculty-schedules/generate | |
|[**timetableGenerateVersion**](#timetablegenerateversion) | **POST** /timetable/versions/generate | |
|[**timetableGetRoomOccupancyPdf**](#timetablegetroomoccupancypdf) | **GET** /timetable/versions/{versionId}/room-occupancy/pdf | |
|[**timetableGetVersionHistory**](#timetablegetversionhistory) | **GET** /timetable/versions/{versionId}/history | |
|[**timetableGetVersionPdf**](#timetablegetversionpdf) | **GET** /timetable/versions/{versionId}/pdf | |
|[**timetableListEntries**](#timetablelistentries) | **GET** /timetable/versions/{versionId}/entries | |
|[**timetableListPendingChangeRequests**](#timetablelistpendingchangerequests) | **GET** /timetable/pending-change-requests | |
|[**timetableListRoomAvailability**](#timetablelistroomavailability) | **GET** /timetable/room-availability/{roomId} | |
|[**timetableListStudentGroups**](#timetableliststudentgroups) | **GET** /timetable/student-groups | |
|[**timetableListTeacherAvailability**](#timetablelistteacheravailability) | **GET** /timetable/teacher-availability/{assistantId} | |
|[**timetableListVersions**](#timetablelistversions) | **GET** /timetable/versions | |
|[**timetableLockEntry**](#timetablelockentry) | **POST** /timetable/entries/{entryId}/lock | |
|[**timetableMyChangeRequests**](#timetablemychangerequests) | **GET** /timetable/my-change-requests | |
|[**timetableMyTimetable**](#timetablemytimetable) | **GET** /timetable/my-timetable | |
|[**timetableMyTimetableForYear**](#timetablemytimetableforyear) | **GET** /timetable/my-timetable/current | |
|[**timetablePublishVersion**](#timetablepublishversion) | **POST** /timetable/versions/{versionId}/publish | |
|[**timetableRejectChangeRequest**](#timetablerejectchangerequest) | **POST** /timetable/change-requests/{requestId}/reject | |
|[**timetableSubmitChangeRequest**](#timetablesubmitchangerequest) | **POST** /timetable/change-requests | |
|[**timetableUnlockEntry**](#timetableunlockentry) | **DELETE** /timetable/entries/{entryId}/lock | |
|[**timetableUpdateEntry**](#timetableupdateentry) | **PATCH** /timetable/entries/{entryId} | |
|[**timetableUpdateStudentGroup**](#timetableupdatestudentgroup) | **PATCH** /timetable/student-groups/{groupId} | |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableCheckEntryConflicts**
> Array<TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner> timetableCheckEntryConflicts()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let entryId: number; // (default to undefined)
let dayOfWeek: number; // (default to undefined)
let startTime: string; // (default to undefined)
let endTime: string; // (default to undefined)
let roomId: number; // (optional) (default to undefined)
let instructorIds: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.timetableCheckEntryConflicts(
    entryId,
    dayOfWeek,
    startTime,
    endTime,
    roomId,
    instructorIds
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **entryId** | [**number**] |  | defaults to undefined|
| **dayOfWeek** | [**number**] |  | defaults to undefined|
| **startTime** | [**string**] |  | defaults to undefined|
| **endTime** | [**string**] |  | defaults to undefined|
| **roomId** | [**number**] |  | (optional) defaults to undefined|
| **instructorIds** | [**string**] |  | (optional) defaults to undefined|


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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableCreateRoomAvailability**
> TimetableListRoomAvailability200ResponseInner timetableCreateRoomAvailability(timetableCreateRoomAvailabilityRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableCreateRoomAvailabilityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let timetableCreateRoomAvailabilityRequest: TimetableCreateRoomAvailabilityRequest; //

const { status, data } = await apiInstance.timetableCreateRoomAvailability(
    timetableCreateRoomAvailabilityRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableCreateRoomAvailabilityRequest** | **TimetableCreateRoomAvailabilityRequest**|  | |


### Return type

**TimetableListRoomAvailability200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableCreateStudentGroup**
> TimetableListStudentGroups200ResponseInner timetableCreateStudentGroup(timetableCreateStudentGroupRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableCreateStudentGroupRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let timetableCreateStudentGroupRequest: TimetableCreateStudentGroupRequest; //

const { status, data } = await apiInstance.timetableCreateStudentGroup(
    timetableCreateStudentGroupRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableCreateStudentGroupRequest** | **TimetableCreateStudentGroupRequest**|  | |


### Return type

**TimetableListStudentGroups200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableCreateTeacherAvailability**
> TimetableListTeacherAvailability200ResponseInner timetableCreateTeacherAvailability(timetableCreateTeacherAvailabilityRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableCreateTeacherAvailabilityRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let timetableCreateTeacherAvailabilityRequest: TimetableCreateTeacherAvailabilityRequest; //

const { status, data } = await apiInstance.timetableCreateTeacherAvailability(
    timetableCreateTeacherAvailabilityRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableCreateTeacherAvailabilityRequest** | **TimetableCreateTeacherAvailabilityRequest**|  | |


### Return type

**TimetableListTeacherAvailability200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableDeleteRoomAvailability**
> DraftDelete200Response timetableDeleteRoomAvailability()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let roomId: number; // (default to undefined)
let availabilityId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableDeleteRoomAvailability(
    roomId,
    availabilityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|
| **availabilityId** | [**number**] |  | defaults to undefined|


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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableDeleteStudentGroup**
> DraftDelete200Response timetableDeleteStudentGroup()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let groupId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableDeleteStudentGroup(
    groupId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **groupId** | [**number**] |  | defaults to undefined|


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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableDeleteTeacherAvailability**
> DraftDelete200Response timetableDeleteTeacherAvailability()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let assistantId: number; // (default to undefined)
let availabilityId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableDeleteTeacherAvailability(
    assistantId,
    availabilityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **assistantId** | [**number**] |  | defaults to undefined|
| **availabilityId** | [**number**] |  | defaults to undefined|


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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableGenerateFacultySchedule**
> TimetableGenerateFacultySchedule200Response timetableGenerateFacultySchedule(timetableGenerateFacultyScheduleRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableGenerateFacultyScheduleRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let timetableGenerateFacultyScheduleRequest: TimetableGenerateFacultyScheduleRequest; //

const { status, data } = await apiInstance.timetableGenerateFacultySchedule(
    timetableGenerateFacultyScheduleRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableGenerateFacultyScheduleRequest** | **TimetableGenerateFacultyScheduleRequest**|  | |


### Return type

**TimetableGenerateFacultySchedule200Response**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableGenerateVersion**
> TimetableGenerateVersion200Response timetableGenerateVersion(timetableGenerateVersionRequest)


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

**TimetableGenerateVersion200Response**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableGetRoomOccupancyPdf**
> File timetableGetRoomOccupancyPdf()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let versionId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableGetRoomOccupancyPdf(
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
|**200** | Binary content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Binary content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableListRoomAvailability**
> Array<TimetableListRoomAvailability200ResponseInner> timetableListRoomAvailability()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let roomId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableListRoomAvailability(
    roomId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **roomId** | [**number**] |  | defaults to undefined|


### Return type

**Array<TimetableListRoomAvailability200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableListStudentGroups**
> Array<TimetableListStudentGroups200ResponseInner> timetableListStudentGroups()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

const { status, data } = await apiInstance.timetableListStudentGroups();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<TimetableListStudentGroups200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableListTeacherAvailability**
> Array<TimetableListTeacherAvailability200ResponseInner> timetableListTeacherAvailability()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let assistantId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableListTeacherAvailability(
    assistantId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **assistantId** | [**number**] |  | defaults to undefined|


### Return type

**Array<TimetableListTeacherAvailability200ResponseInner>**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableLockEntry**
> TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner timetableLockEntry()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let entryId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableLockEntry(
    entryId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **entryId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**304** | No content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableMyTimetableForYear**
> Array<TimetableMyTimetable200ResponseInner> timetableMyTimetableForYear()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let academicYear: string; // (default to undefined)

const { status, data } = await apiInstance.timetableMyTimetableForYear(
    academicYear
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**304** | No content |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableUnlockEntry**
> TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner timetableUnlockEntry()


### Example

```typescript
import {
    TimetableApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let entryId: number; // (default to undefined)

const { status, data } = await apiInstance.timetableUnlockEntry(
    entryId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **entryId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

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
|**200** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **timetableUpdateStudentGroup**
> TimetableListStudentGroups200ResponseInner timetableUpdateStudentGroup(timetableUpdateStudentGroupRequest)


### Example

```typescript
import {
    TimetableApi,
    Configuration,
    TimetableUpdateStudentGroupRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TimetableApi(configuration);

let groupId: number; // (default to undefined)
let timetableUpdateStudentGroupRequest: TimetableUpdateStudentGroupRequest; //

const { status, data } = await apiInstance.timetableUpdateStudentGroup(
    groupId,
    timetableUpdateStudentGroupRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **timetableUpdateStudentGroupRequest** | **TimetableUpdateStudentGroupRequest**|  | |
| **groupId** | [**number**] |  | defaults to undefined|


### Return type

**TimetableListStudentGroups200ResponseInner**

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
|**503** | Feature temporarily unavailable |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

