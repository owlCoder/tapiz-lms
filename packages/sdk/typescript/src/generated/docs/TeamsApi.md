# TeamsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**teamAddMember**](#teamaddmember) | **POST** /teams/{teamId}/members | |
|[**teamAddMembersBulk**](#teamaddmembersbulk) | **POST** /teams/{teamId}/members/bulk | |
|[**teamCreate**](#teamcreate) | **POST** /teams/subjects/{subjectId} | |
|[**teamDelete**](#teamdelete) | **DELETE** /teams/{teamId} | |
|[**teamList**](#teamlist) | **GET** /teams/subjects/{subjectId} | |
|[**teamMyTeam**](#teammyteam) | **GET** /teams/subjects/{subjectId}/my | |
|[**teamRandomize**](#teamrandomize) | **POST** /teams/subjects/{subjectId}/randomize | |
|[**teamRemoveMember**](#teamremovemember) | **DELETE** /teams/{teamId}/members/{studentId} | |
|[**teamRename**](#teamrename) | **PATCH** /teams/{teamId} | |

# **teamAddMember**
> TeamList200ResponseInner teamAddMember(teamAddMemberRequest)


### Example

```typescript
import {
    TeamsApi,
    Configuration,
    TeamAddMemberRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let teamId: number; // (default to undefined)
let teamAddMemberRequest: TeamAddMemberRequest; //

const { status, data } = await apiInstance.teamAddMember(
    teamId,
    teamAddMemberRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamAddMemberRequest** | **TeamAddMemberRequest**|  | |
| **teamId** | [**number**] |  | defaults to undefined|


### Return type

**TeamList200ResponseInner**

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

# **teamAddMembersBulk**
> TeamAddMembersBulk200Response teamAddMembersBulk(teamAddMembersBulkRequest)


### Example

```typescript
import {
    TeamsApi,
    Configuration,
    TeamAddMembersBulkRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let teamId: number; // (default to undefined)
let teamAddMembersBulkRequest: TeamAddMembersBulkRequest; //

const { status, data } = await apiInstance.teamAddMembersBulk(
    teamId,
    teamAddMembersBulkRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamAddMembersBulkRequest** | **TeamAddMembersBulkRequest**|  | |
| **teamId** | [**number**] |  | defaults to undefined|


### Return type

**TeamAddMembersBulk200Response**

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

# **teamCreate**
> TeamList200ResponseInner teamCreate(teamCreateRequest)


### Example

```typescript
import {
    TeamsApi,
    Configuration,
    TeamCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let subjectId: number; // (default to undefined)
let teamCreateRequest: TeamCreateRequest; //

const { status, data } = await apiInstance.teamCreate(
    subjectId,
    teamCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamCreateRequest** | **TeamCreateRequest**|  | |
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**TeamList200ResponseInner**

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

# **teamDelete**
> AuthUnlockSession200Response teamDelete()


### Example

```typescript
import {
    TeamsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let teamId: number; // (default to undefined)

const { status, data } = await apiInstance.teamDelete(
    teamId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamId** | [**number**] |  | defaults to undefined|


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
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **teamList**
> Array<TeamList200ResponseInner> teamList()


### Example

```typescript
import {
    TeamsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.teamList(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**Array<TeamList200ResponseInner>**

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

# **teamMyTeam**
> TeamMyTeam200Response teamMyTeam()


### Example

```typescript
import {
    TeamsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.teamMyTeam(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**TeamMyTeam200Response**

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

# **teamRandomize**
> Array<TeamList200ResponseInner> teamRandomize(teamRandomizeRequest)


### Example

```typescript
import {
    TeamsApi,
    Configuration,
    TeamRandomizeRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let subjectId: number; // (default to undefined)
let teamRandomizeRequest: TeamRandomizeRequest; //

const { status, data } = await apiInstance.teamRandomize(
    subjectId,
    teamRandomizeRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamRandomizeRequest** | **TeamRandomizeRequest**|  | |
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**Array<TeamList200ResponseInner>**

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

# **teamRemoveMember**
> TeamList200ResponseInner teamRemoveMember()


### Example

```typescript
import {
    TeamsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let teamId: number; // (default to undefined)
let studentId: number; // (default to undefined)

const { status, data } = await apiInstance.teamRemoveMember(
    teamId,
    studentId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamId** | [**number**] |  | defaults to undefined|
| **studentId** | [**number**] |  | defaults to undefined|


### Return type

**TeamList200ResponseInner**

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

# **teamRename**
> TeamList200ResponseInner teamRename(teamRenameRequest)


### Example

```typescript
import {
    TeamsApi,
    Configuration,
    TeamRenameRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new TeamsApi(configuration);

let teamId: number; // (default to undefined)
let teamRenameRequest: TeamRenameRequest; //

const { status, data } = await apiInstance.teamRename(
    teamId,
    teamRenameRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **teamRenameRequest** | **TeamRenameRequest**|  | |
| **teamId** | [**number**] |  | defaults to undefined|


### Return type

**TeamList200ResponseInner**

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

