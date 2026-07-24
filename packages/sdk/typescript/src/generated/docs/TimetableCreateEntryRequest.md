# TimetableCreateEntryRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | **number** |  | [default to undefined]
**roomId** | **number** |  | [optional] [default to undefined]
**dayOfWeek** | **number** |  | [default to undefined]
**startTime** | **string** |  | [default to undefined]
**endTime** | **string** |  | [default to undefined]
**sessionType** | **string** |  | [default to undefined]
**groupLabel** | **string** |  | [default to '']
**parityWeek** | **string** |  | [default to ParityWeekEnum_all]
**note** | **string** |  | [default to '']
**instructorIds** | **Array&lt;number&gt;** |  | [default to undefined]
**studentGroupId** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { TimetableCreateEntryRequest } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableCreateEntryRequest = {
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
