# OfficeHoursApi

All URIs are relative to */api*

|Method | HTTP request | Description|
|------------- | ------------- | -------------|
|[**officeHoursBookSlot**](#officehoursbookslot) | **POST** /office-hours/slots/{slotId}/book | |
|[**officeHoursBySubject**](#officehoursbysubject) | **GET** /office-hours/subject/{subjectId} | |
|[**officeHoursCancelBooking**](#officehourscancelbooking) | **DELETE** /office-hours/slots/{slotId}/book | |
|[**officeHoursCreateSlot**](#officehourscreateslot) | **POST** /office-hours/slots | |
|[**officeHoursDeleteSlot**](#officehoursdeleteslot) | **DELETE** /office-hours/slots/{slotId} | |
|[**officeHoursListSlots**](#officehourslistslots) | **GET** /office-hours/slots | |
|[**officeHoursMyBookings**](#officehoursmybookings) | **GET** /office-hours/my-bookings | |
|[**officeHoursSlotBookings**](#officehoursslotbookings) | **GET** /office-hours/slots/{slotId}/bookings | |
|[**officeHoursUpdateSlot**](#officehoursupdateslot) | **PATCH** /office-hours/slots/{slotId} | |

# **officeHoursBookSlot**
> OfficeHoursSlotBookings200ResponseInner officeHoursBookSlot(officeHoursBookSlotRequest)


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration,
    OfficeHoursBookSlotRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let slotId: number; // (default to undefined)
let officeHoursBookSlotRequest: OfficeHoursBookSlotRequest; //

const { status, data } = await apiInstance.officeHoursBookSlot(
    slotId,
    officeHoursBookSlotRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **officeHoursBookSlotRequest** | **OfficeHoursBookSlotRequest**|  | |
| **slotId** | [**number**] |  | defaults to undefined|


### Return type

**OfficeHoursSlotBookings200ResponseInner**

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

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **officeHoursBySubject**
> Array<OfficeHoursListSlots200ResponseInner> officeHoursBySubject()


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let subjectId: number; // (default to undefined)

const { status, data } = await apiInstance.officeHoursBySubject(
    subjectId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **subjectId** | [**number**] |  | defaults to undefined|


### Return type

**Array<OfficeHoursListSlots200ResponseInner>**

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

# **officeHoursCancelBooking**
> DraftDelete200Response officeHoursCancelBooking()


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let slotId: number; // (default to undefined)

const { status, data } = await apiInstance.officeHoursCancelBooking(
    slotId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **slotId** | [**number**] |  | defaults to undefined|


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

# **officeHoursCreateSlot**
> OfficeHoursListSlots200ResponseInner officeHoursCreateSlot(officeHoursCreateSlotRequest)


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration,
    OfficeHoursCreateSlotRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let officeHoursCreateSlotRequest: OfficeHoursCreateSlotRequest; //

const { status, data } = await apiInstance.officeHoursCreateSlot(
    officeHoursCreateSlotRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **officeHoursCreateSlotRequest** | **OfficeHoursCreateSlotRequest**|  | |


### Return type

**OfficeHoursListSlots200ResponseInner**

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

# **officeHoursDeleteSlot**
> DraftDelete200Response officeHoursDeleteSlot()


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let slotId: number; // (default to undefined)

const { status, data } = await apiInstance.officeHoursDeleteSlot(
    slotId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **slotId** | [**number**] |  | defaults to undefined|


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

# **officeHoursListSlots**
> Array<OfficeHoursListSlots200ResponseInner> officeHoursListSlots()


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let upcoming: 'true' | 'false'; // (optional) (default to 'true')

const { status, data } = await apiInstance.officeHoursListSlots(
    upcoming
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **upcoming** | [**&#39;true&#39; | &#39;false&#39;**]**Array<&#39;true&#39; &#124; &#39;false&#39;>** |  | (optional) defaults to 'true'|


### Return type

**Array<OfficeHoursListSlots200ResponseInner>**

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

# **officeHoursMyBookings**
> Array<OfficeHoursSlotBookings200ResponseInner> officeHoursMyBookings()


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

const { status, data } = await apiInstance.officeHoursMyBookings();
```

### Parameters
This endpoint does not have any parameters.


### Return type

**Array<OfficeHoursSlotBookings200ResponseInner>**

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

# **officeHoursSlotBookings**
> Array<OfficeHoursSlotBookings200ResponseInner> officeHoursSlotBookings()


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let slotId: number; // (default to undefined)

const { status, data } = await apiInstance.officeHoursSlotBookings(
    slotId
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **slotId** | [**number**] |  | defaults to undefined|


### Return type

**Array<OfficeHoursSlotBookings200ResponseInner>**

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

# **officeHoursUpdateSlot**
> OfficeHoursListSlots200ResponseInner officeHoursUpdateSlot(officeHoursCreateSlotRequest)


### Example

```typescript
import {
    OfficeHoursApi,
    Configuration,
    OfficeHoursCreateSlotRequest
} from '@tapizlabs/sdk-generated-ts';

const configuration = new Configuration();
const apiInstance = new OfficeHoursApi(configuration);

let slotId: number; // (default to undefined)
let officeHoursCreateSlotRequest: OfficeHoursCreateSlotRequest; //

const { status, data } = await apiInstance.officeHoursUpdateSlot(
    slotId,
    officeHoursCreateSlotRequest
);
```

### Parameters

|Name | Type | Description  | Notes|
|------------- | ------------- | ------------- | -------------|
| **officeHoursCreateSlotRequest** | **OfficeHoursCreateSlotRequest**|  | |
| **slotId** | [**number**] |  | defaults to undefined|


### Return type

**OfficeHoursListSlots200ResponseInner**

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

