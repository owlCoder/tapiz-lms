# KnowledgeApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**knowledgeBankAttemptsExport**](#knowledgebankattemptsexport) | **GET** /knowledge/banks/{bankId}/attempts-export | |
|[**knowledgeBankCreate**](#knowledgebankcreate) | **POST** /knowledge/banks/subject/{subjectId} | |
|[**knowledgeBankDelete**](#knowledgebankdelete) | **DELETE** /knowledge/banks/{bankId} | |
|[**knowledgeBankDeleteSummary**](#knowledgebankdeletesummary) | **GET** /knowledge/banks/{bankId}/delete-summary | |
|[**knowledgeBankDetail**](#knowledgebankdetail) | **GET** /knowledge/banks/{bankId} | |
|[**knowledgeBankDrawByDistribution**](#knowledgebankdrawbydistribution) | **POST** /knowledge/banks/{bankId}/draw-by-distribution | |
|[**knowledgeBankDrawRandom**](#knowledgebankdrawrandom) | **GET** /knowledge/banks/{bankId}/random | |
|[**knowledgeBankImport**](#knowledgebankimport) | **POST** /knowledge/banks/subject/{subjectId}/import | |
|[**knowledgeBankLinkSubject**](#knowledgebanklinksubject) | **POST** /knowledge/banks/{bankId}/subjects/{subjectId} | |
|[**knowledgeBankQuestionBulkCreate**](#knowledgebankquestionbulkcreate) | **POST** /knowledge/banks/{bankId}/questions/bulk | |
|[**knowledgeBankQuestionCreate**](#knowledgebankquestioncreate) | **POST** /knowledge/banks/{bankId}/questions | |
|[**knowledgeBankQuestionDelete**](#knowledgebankquestiondelete) | **DELETE** /knowledge/banks/{bankId}/questions/{questionId} | |
|[**knowledgeBankQuestionUpdate**](#knowledgebankquestionupdate) | **PATCH** /knowledge/banks/{bankId}/questions/{questionId} | |
|[**knowledgeBankQuestionsPaged**](#knowledgebankquestionspaged) | **GET** /knowledge/banks/{bankId}/questions | |
|[**knowledgeBankTagCreate**](#knowledgebanktagcreate) | **POST** /knowledge/banks/{bankId}/tags | |
|[**knowledgeBankTagsList**](#knowledgebanktagslist) | **GET** /knowledge/banks/{bankId}/tags | |
|[**knowledgeBankUnlinkSubject**](#knowledgebankunlinksubject) | **DELETE** /knowledge/banks/{bankId}/subjects/{subjectId} | |
|[**knowledgeBankUpdate**](#knowledgebankupdate) | **PATCH** /knowledge/banks/{bankId} | |
|[**knowledgeBanksBySubject**](#knowledgebanksbysubject) | **GET** /knowledge/banks/subject/{subjectId} | |
|[**knowledgeDuplicateGroups**](#knowledgeduplicategroups) | **GET** /knowledge/practical/{activityId}/duplicates | |
|[**knowledgeGradingQueue**](#knowledgegradingqueue) | **GET** /knowledge/practical/grading-queue | |
|[**knowledgeMySubmission**](#knowledgemysubmission) | **GET** /knowledge/practical/{activityId}/my-submission | |
|[**knowledgePracticalAttachmentDelete**](#knowledgepracticalattachmentdelete) | **DELETE** /knowledge/practical/{activityId}/attachments/{attachmentId} | |
|[**knowledgePracticalAttachmentDownload**](#knowledgepracticalattachmentdownload) | **GET** /knowledge/practical/attachments/{attachmentId}/download | |
|[**knowledgePracticalBySubject**](#knowledgepracticalbysubject) | **GET** /knowledge/practical/subject/{subjectId} | |
|[**knowledgePracticalCreate**](#knowledgepracticalcreate) | **POST** /knowledge/practical/subject/{subjectId} | |
|[**knowledgePracticalDelete**](#knowledgepracticaldelete) | **DELETE** /knowledge/practical/{activityId} | |
|[**knowledgePracticalDetail**](#knowledgepracticaldetail) | **GET** /knowledge/practical/{activityId} | |
|[**knowledgePracticalUpdate**](#knowledgepracticalupdate) | **PATCH** /knowledge/practical/{activityId} | |
|[**knowledgeQuestionBulkTagsSet**](#knowledgequestionbulktagsset) | **PUT** /knowledge/questions/bulk-tags | |
|[**knowledgeQuestionTagsSet**](#knowledgequestiontagsset) | **PUT** /knowledge/questions/{questionId}/tags | |
|[**knowledgeQuizAvailabilityClear**](#knowledgequizavailabilityclear) | **DELETE** /knowledge/quizzes/{quizId}/availability/team/{teamId} | |
|[**knowledgeQuizAvailabilityList**](#knowledgequizavailabilitylist) | **GET** /knowledge/quizzes/{quizId}/availability | |
|[**knowledgeQuizAvailabilitySet**](#knowledgequizavailabilityset) | **PUT** /knowledge/quizzes/{quizId}/availability/team/{teamId} | |
|[**knowledgeQuizCreate**](#knowledgequizcreate) | **POST** /knowledge/quizzes/subject/{subjectId} | |
|[**knowledgeQuizDelete**](#knowledgequizdelete) | **DELETE** /knowledge/quizzes/{quizId} | |
|[**knowledgeQuizDetail**](#knowledgequizdetail) | **GET** /knowledge/quizzes/{quizId} | |
|[**knowledgeQuizMyAvailability**](#knowledgequizmyavailability) | **GET** /knowledge/quizzes/{quizId}/my-availability | |
|[**knowledgeQuizQuestionStats**](#knowledgequizquestionstats) | **GET** /knowledge/quizzes/{quizId}/question-stats | |
|[**knowledgeQuizResults**](#knowledgequizresults) | **GET** /knowledge/quizzes/{quizId}/results | |
|[**knowledgeQuizSyncGrades**](#knowledgequizsyncgrades) | **POST** /knowledge/quizzes/{quizId}/sync-grades | |
|[**knowledgeQuizUpdate**](#knowledgequizupdate) | **PATCH** /knowledge/quizzes/{quizId} | |
|[**knowledgeSubmissionFileDelete**](#knowledgesubmissionfiledelete) | **DELETE** /knowledge/practical/{activityId}/submit/{fileId} | |
|[**knowledgeSubmissionFileDownload**](#knowledgesubmissionfiledownload) | **GET** /knowledge/practical/submission-files/{fileId}/download | |
|[**knowledgeSubmissionGrade**](#knowledgesubmissiongrade) | **PATCH** /knowledge/practical/submissions/{submissionId}/grade | |
|[**knowledgeSubmissionsList**](#knowledgesubmissionslist) | **GET** /knowledge/practical/{activityId}/submissions | |
|[**knowledgeTagDelete**](#knowledgetagdelete) | **DELETE** /knowledge/tags/{tagId} | |
|[**knowledgeTagUpdate**](#knowledgetagupdate) | **PATCH** /knowledge/tags/{tagId} | |

# **knowledgeBankAttemptsExport**
> Array<KnowledgeBankAttemptsExport200ResponseInner> knowledgeBankAttemptsExport()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankAttemptsExport(
    bankId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgeBankAttemptsExport200ResponseInner>**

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

# **knowledgeBankCreate**
> KnowledgeBankCreate201Response knowledgeBankCreate(knowledgeBankCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let subjectId: number; // (default to undefined)
let knowledgeBankCreateRequest: KnowledgeBankCreateRequest; //

const { status, data } = await apiInstance.knowledgeBankCreate(
    subjectId,
    knowledgeBankCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankCreateRequest** | **KnowledgeBankCreateRequest**|  | |
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankCreate201Response**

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

# **knowledgeBankDelete**
> DraftDelete200Response knowledgeBankDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankDelete(
    bankId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankDeleteSummary**
> KnowledgeBankDeleteSummary200Response knowledgeBankDeleteSummary()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankDeleteSummary(
    bankId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankDeleteSummary200Response**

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

# **knowledgeBankDetail**
> KnowledgeBankDetail200Response knowledgeBankDetail()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankDetail(
    bankId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankDetail200Response**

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

# **knowledgeBankDrawByDistribution**
> Array<KnowledgeBankDrawRandom200ResponseInner> knowledgeBankDrawByDistribution(knowledgeBankDrawByDistributionRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankDrawByDistributionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let knowledgeBankDrawByDistributionRequest: KnowledgeBankDrawByDistributionRequest; //

const { status, data } = await apiInstance.knowledgeBankDrawByDistribution(
    bankId,
    knowledgeBankDrawByDistributionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankDrawByDistributionRequest** | **KnowledgeBankDrawByDistributionRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgeBankDrawRandom200ResponseInner>**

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

# **knowledgeBankDrawRandom**
> Array<KnowledgeBankDrawRandom200ResponseInner> knowledgeBankDrawRandom()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let count: number; // (optional) (default to 10)

const { status, data } = await apiInstance.knowledgeBankDrawRandom(
    bankId,
    count
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|
| **count** | [**number**] |  | (optional) defaults to 10|


### Return type

**Array<KnowledgeBankDrawRandom200ResponseInner>**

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

# **knowledgeBankImport**
> KnowledgeBankImport201Response knowledgeBankImport(knowledgeBankImportRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankImportRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let subjectId: number; // (default to undefined)
let knowledgeBankImportRequest: KnowledgeBankImportRequest; //

const { status, data } = await apiInstance.knowledgeBankImport(
    subjectId,
    knowledgeBankImportRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankImportRequest** | **KnowledgeBankImportRequest**|  | |
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankImport201Response**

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

# **knowledgeBankLinkSubject**
> DraftDelete200Response knowledgeBankLinkSubject()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankLinkSubject(
    bankId,
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|
| **subjectId** | [**number**] |  | defaults to undefined|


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
|**201** | Success |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**400** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**401** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**403** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**409** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankQuestionBulkCreate**
> Array<KnowledgeBankDetail200ResponseQuestionsInner> knowledgeBankQuestionBulkCreate(knowledgeBankQuestionBulkCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankQuestionBulkCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let knowledgeBankQuestionBulkCreateRequest: KnowledgeBankQuestionBulkCreateRequest; //

const { status, data } = await apiInstance.knowledgeBankQuestionBulkCreate(
    bankId,
    knowledgeBankQuestionBulkCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankQuestionBulkCreateRequest** | **KnowledgeBankQuestionBulkCreateRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgeBankDetail200ResponseQuestionsInner>**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankQuestionCreate**
> KnowledgeBankDetail200ResponseQuestionsInner knowledgeBankQuestionCreate(knowledgeBankQuestionCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankQuestionCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let knowledgeBankQuestionCreateRequest: KnowledgeBankQuestionCreateRequest; //

const { status, data } = await apiInstance.knowledgeBankQuestionCreate(
    bankId,
    knowledgeBankQuestionCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankQuestionCreateRequest** | **KnowledgeBankQuestionCreateRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankDetail200ResponseQuestionsInner**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankQuestionDelete**
> DraftDelete200Response knowledgeBankQuestionDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let questionId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankQuestionDelete(
    bankId,
    questionId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|
| **questionId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankQuestionUpdate**
> KnowledgeBankDetail200ResponseQuestionsInner knowledgeBankQuestionUpdate(knowledgeBankQuestionUpdateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankQuestionUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let questionId: number; // (default to undefined)
let knowledgeBankQuestionUpdateRequest: KnowledgeBankQuestionUpdateRequest; //

const { status, data } = await apiInstance.knowledgeBankQuestionUpdate(
    bankId,
    questionId,
    knowledgeBankQuestionUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankQuestionUpdateRequest** | **KnowledgeBankQuestionUpdateRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|
| **questionId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankDetail200ResponseQuestionsInner**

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

# **knowledgeBankQuestionsPaged**
> KnowledgeBankQuestionsPaged200Response knowledgeBankQuestionsPaged()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 10)
let search: string; // (optional) (default to undefined)

const { status, data } = await apiInstance.knowledgeBankQuestionsPaged(
    bankId,
    page,
    limit,
    search
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 10|
| **search** | [**string**] |  | (optional) defaults to undefined|


### Return type

**KnowledgeBankQuestionsPaged200Response**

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

# **knowledgeBankTagCreate**
> KnowledgeBankTagsList200ResponseInner knowledgeBankTagCreate(knowledgeBankTagCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankTagCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let knowledgeBankTagCreateRequest: KnowledgeBankTagCreateRequest; //

const { status, data } = await apiInstance.knowledgeBankTagCreate(
    bankId,
    knowledgeBankTagCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankTagCreateRequest** | **KnowledgeBankTagCreateRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankTagsList200ResponseInner**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankTagsList**
> Array<KnowledgeBankTagsList200ResponseInner> knowledgeBankTagsList()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankTagsList(
    bankId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgeBankTagsList200ResponseInner>**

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

# **knowledgeBankUnlinkSubject**
> DraftDelete200Response knowledgeBankUnlinkSubject()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeBankUnlinkSubject(
    bankId,
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **bankId** | [**number**] |  | defaults to undefined|
| **subjectId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeBankUpdate**
> KnowledgeBankCreate201Response knowledgeBankUpdate(knowledgeBankCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeBankCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let bankId: number; // (default to undefined)
let knowledgeBankCreateRequest: KnowledgeBankCreateRequest; //

const { status, data } = await apiInstance.knowledgeBankUpdate(
    bankId,
    knowledgeBankCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeBankCreateRequest** | **KnowledgeBankCreateRequest**|  | |
| **bankId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankCreate201Response**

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

# **knowledgeBanksBySubject**
> KnowledgeBanksBySubject200Response knowledgeBanksBySubject()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let subjectId: number; // (default to undefined)
let page: number; // (optional) (default to 1)
let limit: number; // (optional) (default to 10)

const { status, data } = await apiInstance.knowledgeBanksBySubject(
    subjectId,
    page,
    limit
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|
| **page** | [**number**] |  | (optional) defaults to 1|
| **limit** | [**number**] |  | (optional) defaults to 10|


### Return type

**KnowledgeBanksBySubject200Response**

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

# **knowledgeDuplicateGroups**
> Array<KnowledgeDuplicateGroups200ResponseInner> knowledgeDuplicateGroups()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeDuplicateGroups(
    activityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgeDuplicateGroups200ResponseInner>**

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

# **knowledgeGradingQueue**
> Array<KnowledgeGradingQueue200ResponseInner> knowledgeGradingQueue()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

const { status, data } = await apiInstance.knowledgeGradingQueue();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<KnowledgeGradingQueue200ResponseInner>**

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

# **knowledgeMySubmission**
> KnowledgeMySubmission200Response knowledgeMySubmission()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeMySubmission(
    activityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeMySubmission200Response**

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

# **knowledgePracticalAttachmentDelete**
> DraftDelete200Response knowledgePracticalAttachmentDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)
let attachmentId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgePracticalAttachmentDelete(
    activityId,
    attachmentId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|
| **attachmentId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgePracticalAttachmentDownload**
> PostAttachmentDownload200Response knowledgePracticalAttachmentDownload()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let attachmentId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgePracticalAttachmentDownload(
    attachmentId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **attachmentId** | [**number**] |  | defaults to undefined|


### Return type

**PostAttachmentDownload200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgePracticalBySubject**
> Array<KnowledgePracticalBySubject200ResponseInner> knowledgePracticalBySubject()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgePracticalBySubject(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgePracticalBySubject200ResponseInner>**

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
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgePracticalCreate**
> KnowledgePracticalCreate201Response knowledgePracticalCreate(knowledgePracticalCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgePracticalCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let subjectId: number; // (default to undefined)
let knowledgePracticalCreateRequest: KnowledgePracticalCreateRequest; //

const { status, data } = await apiInstance.knowledgePracticalCreate(
    subjectId,
    knowledgePracticalCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgePracticalCreateRequest** | **KnowledgePracticalCreateRequest**|  | |
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgePracticalCreate201Response**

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

# **knowledgePracticalDelete**
> DraftDelete200Response knowledgePracticalDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgePracticalDelete(
    activityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgePracticalDetail**
> KnowledgePracticalDetail200Response knowledgePracticalDetail()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgePracticalDetail(
    activityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgePracticalDetail200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgePracticalUpdate**
> KnowledgePracticalCreate201Response knowledgePracticalUpdate(knowledgePracticalUpdateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgePracticalUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)
let knowledgePracticalUpdateRequest: KnowledgePracticalUpdateRequest; //

const { status, data } = await apiInstance.knowledgePracticalUpdate(
    activityId,
    knowledgePracticalUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgePracticalUpdateRequest** | **KnowledgePracticalUpdateRequest**|  | |
| **activityId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgePracticalCreate201Response**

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

# **knowledgeQuestionBulkTagsSet**
> DraftDelete200Response knowledgeQuestionBulkTagsSet(knowledgeQuestionBulkTagsSetRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeQuestionBulkTagsSetRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let knowledgeQuestionBulkTagsSetRequest: KnowledgeQuestionBulkTagsSetRequest; //

const { status, data } = await apiInstance.knowledgeQuestionBulkTagsSet(
    knowledgeQuestionBulkTagsSetRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeQuestionBulkTagsSetRequest** | **KnowledgeQuestionBulkTagsSetRequest**|  | |


### Return type

**DraftDelete200Response**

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

# **knowledgeQuestionTagsSet**
> DraftDelete200Response knowledgeQuestionTagsSet(knowledgeQuestionTagsSetRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeQuestionTagsSetRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let questionId: number; // (default to undefined)
let knowledgeQuestionTagsSetRequest: KnowledgeQuestionTagsSetRequest; //

const { status, data } = await apiInstance.knowledgeQuestionTagsSet(
    questionId,
    knowledgeQuestionTagsSetRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeQuestionTagsSetRequest** | **KnowledgeQuestionTagsSetRequest**|  | |
| **questionId** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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

# **knowledgeQuizAvailabilityClear**
> DraftDelete200Response knowledgeQuizAvailabilityClear()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)
let teamId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizAvailabilityClear(
    quizId,
    teamId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|
| **teamId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeQuizAvailabilityList**
> KnowledgeQuizAvailabilityList200Response knowledgeQuizAvailabilityList()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizAvailabilityList(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizAvailabilityList200Response**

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

# **knowledgeQuizAvailabilitySet**
> KnowledgeQuizAvailabilityList200ResponseOverridesInner knowledgeQuizAvailabilitySet(knowledgeQuizAvailabilitySetRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeQuizAvailabilitySetRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)
let teamId: number; // (default to undefined)
let knowledgeQuizAvailabilitySetRequest: KnowledgeQuizAvailabilitySetRequest; //

const { status, data } = await apiInstance.knowledgeQuizAvailabilitySet(
    quizId,
    teamId,
    knowledgeQuizAvailabilitySetRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeQuizAvailabilitySetRequest** | **KnowledgeQuizAvailabilitySetRequest**|  | |
| **quizId** | [**number**] |  | defaults to undefined|
| **teamId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizAvailabilityList200ResponseOverridesInner**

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

# **knowledgeQuizCreate**
> KnowledgeQuizUpdate200Response knowledgeQuizCreate(knowledgeQuizCreateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeQuizCreateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let subjectId: number; // (default to undefined)
let knowledgeQuizCreateRequest: KnowledgeQuizCreateRequest; //

const { status, data } = await apiInstance.knowledgeQuizCreate(
    subjectId,
    knowledgeQuizCreateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeQuizCreateRequest** | **KnowledgeQuizCreateRequest**|  | |
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizUpdate200Response**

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

# **knowledgeQuizDelete**
> DraftDelete200Response knowledgeQuizDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizDelete(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeQuizDetail**
> KnowledgeQuizDetail200Response knowledgeQuizDetail()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizDetail(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizDetail200Response**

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
|**404** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeQuizMyAvailability**
> KnowledgeQuizMyAvailability200Response knowledgeQuizMyAvailability()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizMyAvailability(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizMyAvailability200Response**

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

# **knowledgeQuizQuestionStats**
> KnowledgeQuizQuestionStats200Response knowledgeQuizQuestionStats()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizQuestionStats(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizQuestionStats200Response**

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

# **knowledgeQuizResults**
> KnowledgeQuizResults200Response knowledgeQuizResults()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizResults(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizResults200Response**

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

# **knowledgeQuizSyncGrades**
> KnowledgeQuizSyncGrades200Response knowledgeQuizSyncGrades()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeQuizSyncGrades(
    quizId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizSyncGrades200Response**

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
|**423** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |
|**500** | Error |  * X-Request-ID - Correlation id for support and server-log lookup. <br>  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeQuizUpdate**
> KnowledgeQuizUpdate200Response knowledgeQuizUpdate(knowledgeQuizUpdateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeQuizUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let quizId: number; // (default to undefined)
let knowledgeQuizUpdateRequest: KnowledgeQuizUpdateRequest; //

const { status, data } = await apiInstance.knowledgeQuizUpdate(
    quizId,
    knowledgeQuizUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeQuizUpdateRequest** | **KnowledgeQuizUpdateRequest**|  | |
| **quizId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeQuizUpdate200Response**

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

# **knowledgeSubmissionFileDelete**
> DraftDelete200Response knowledgeSubmissionFileDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)
let fileId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeSubmissionFileDelete(
    activityId,
    fileId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|
| **fileId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeSubmissionFileDownload**
> PostAttachmentDownload200Response knowledgeSubmissionFileDownload()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let fileId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeSubmissionFileDownload(
    fileId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **fileId** | [**number**] |  | defaults to undefined|


### Return type

**PostAttachmentDownload200Response**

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

# **knowledgeSubmissionGrade**
> DraftDelete200Response knowledgeSubmissionGrade(knowledgeSubmissionGradeRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeSubmissionGradeRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let submissionId: number; // (default to undefined)
let knowledgeSubmissionGradeRequest: KnowledgeSubmissionGradeRequest; //

const { status, data } = await apiInstance.knowledgeSubmissionGrade(
    submissionId,
    knowledgeSubmissionGradeRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeSubmissionGradeRequest** | **KnowledgeSubmissionGradeRequest**|  | |
| **submissionId** | [**number**] |  | defaults to undefined|


### Return type

**DraftDelete200Response**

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

# **knowledgeSubmissionsList**
> Array<KnowledgeSubmissionsList200ResponseInner> knowledgeSubmissionsList()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let activityId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeSubmissionsList(
    activityId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **activityId** | [**number**] |  | defaults to undefined|


### Return type

**Array<KnowledgeSubmissionsList200ResponseInner>**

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

# **knowledgeTagDelete**
> DraftDelete200Response knowledgeTagDelete()


### Example

```typescript
import {
    KnowledgeApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let tagId: number; // (default to undefined)

const { status, data } = await apiInstance.knowledgeTagDelete(
    tagId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **tagId** | [**number**] |  | defaults to undefined|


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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **knowledgeTagUpdate**
> KnowledgeBankTagsList200ResponseInner knowledgeTagUpdate(knowledgeTagUpdateRequest)


### Example

```typescript
import {
    KnowledgeApi,
    Configuration,
    KnowledgeTagUpdateRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new KnowledgeApi(configuration);

let tagId: number; // (default to undefined)
let knowledgeTagUpdateRequest: KnowledgeTagUpdateRequest; //

const { status, data } = await apiInstance.knowledgeTagUpdate(
    tagId,
    knowledgeTagUpdateRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **knowledgeTagUpdateRequest** | **KnowledgeTagUpdateRequest**|  | |
| **tagId** | [**number**] |  | defaults to undefined|


### Return type

**KnowledgeBankTagsList200ResponseInner**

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

