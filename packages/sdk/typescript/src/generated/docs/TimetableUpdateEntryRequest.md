# TimetableUpdateEntryRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | **number** |  | [optional] [default to undefined]
**roomId** | **number** |  | [optional] [default to undefined]
**dayOfWeek** | **number** |  | [optional] [default to undefined]
**startTime** | **string** |  | [optional] [default to undefined]
**endTime** | **string** |  | [optional] [default to undefined]
**sessionType** | **string** |  | [optional] [default to undefined]
**groupLabel** | **string** |  | [optional] [default to undefined]
**parityWeek** | **string** |  | [optional] [default to undefined]
**note** | **string** |  | [optional] [default to undefined]
**instructorIds** | **Array&lt;number&gt;** |  | [optional] [default to undefined]
**studentGroupId** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { TimetableUpdateEntryRequest } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableUpdateEntryRequest = {
    subjectId,
    roomId,
    dayOfWeek,
    startTime,
    endTime,
    sessionType,
    groupLabel,
    parityWeek,
    note,
    instructorIds,
    studentGroupId,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
