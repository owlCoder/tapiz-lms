# TimetableSubmitChangeRequestRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**entryId** | **number** |  | [default to undefined]
**changeType** | **string** |  | [default to undefined]
**proposedInstructorId** | **number** |  | [optional] [default to undefined]
**proposedRoomId** | **number** |  | [optional] [default to undefined]
**proposedDayOfWeek** | **number** |  | [optional] [default to undefined]
**proposedStartTime** | **string** |  | [optional] [default to undefined]
**proposedEndTime** | **string** |  | [optional] [default to undefined]
**reason** | **string** |  | [default to '']

## Example

```typescript
import { TimetableSubmitChangeRequestRequest } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableSubmitChangeRequestRequest = {
    entryId,
    changeType,
    proposedInstructorId,
    proposedRoomId,
    proposedDayOfWeek,
    proposedStartTime,
    proposedEndTime,
    reason,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
