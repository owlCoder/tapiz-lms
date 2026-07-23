# ResourceBookingCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**resourceId** | **number** |  | [default to undefined]
**startTime** | **string** |  | [default to undefined]
**endTime** | **string** |  | [default to undefined]
**purpose** | **string** |  | [default to '']
**departmentId** | **number** |  | [optional] [default to undefined]
**chairId** | **number** |  | [optional] [default to undefined]
**studyProgramId** | **number** |  | [optional] [default to undefined]
**guestName** | **string** |  | [optional] [default to undefined]
**guestEmail** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { ResourceBookingCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: ResourceBookingCreateRequest = {
    resourceId,
    startTime,
    endTime,
    purpose,
    departmentId,
    chairId,
    studyProgramId,
    guestName,
    guestEmail,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
