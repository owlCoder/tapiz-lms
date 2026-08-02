# AssistantsApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**assistantGetAll**](#assistantgetall) | **GET** /assistants | |
|[**assistantUpdateMyInstitution**](#assistantupdatemyinstitution) | **PATCH** /assistants/me/institution | |

# **assistantGetAll**
> Array<AssistantGetAll200ResponseInner> assistantGetAll()


### Example

```typescript
import {
    AssistantsApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AssistantsApi(configuration);

const { status, data } = await apiInstance.assistantGetAll();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<AssistantGetAll200ResponseInner>**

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

# **assistantUpdateMyInstitution**
> DraftDelete200Response assistantUpdateMyInstitution(assistantUpdateMyInstitutionRequest)


### Example

```typescript
import {
    AssistantsApi,
    Configuration,
    AssistantUpdateMyInstitutionRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new AssistantsApi(configuration);

let assistantUpdateMyInstitutionRequest: AssistantUpdateMyInstitutionRequest; //

const { status, data } = await apiInstance.assistantUpdateMyInstitution(
    assistantUpdateMyInstitutionRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **assistantUpdateMyInstitutionRequest** | **AssistantUpdateMyInstitutionRequest**|  | |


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

