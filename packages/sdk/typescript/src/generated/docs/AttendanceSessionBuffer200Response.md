# AttendanceSessionBuffer200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**cacheAvailable** | **boolean** |  | [default to undefined]
**pending** | **number** |  | [default to undefined]
**pendingStudentIds** | **Array&lt;number&gt;** |  | [default to undefined]
**oldestPendingAt** | **string** |  | [default to undefined]
**lastFlushAt** | **string** |  | [default to undefined]
**lastFlushError** | [**AttendanceSessionBuffer200ResponseLastFlushError**](AttendanceSessionBuffer200ResponseLastFlushError.md) |  | [default to undefined]

## Example

```typescript
import { AttendanceSessionBuffer200Response } from '@tapizlabs/sdk-generated-ts';

const instance: AttendanceSessionBuffer200Response = {
    cacheAvailable,
    pending,
    pendingStudentIds,
    oldestPendingAt,
    lastFlushAt,
    lastFlushError,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
