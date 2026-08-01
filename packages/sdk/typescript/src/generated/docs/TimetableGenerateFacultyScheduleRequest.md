# TimetableGenerateFacultyScheduleRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**academicYear** | **string** |  | [default to undefined]
**solverTimeLimitMs** | **number** |  | [optional] [default to undefined]
**includeSaturday** | **boolean** |  | [default to false]
**plans** | [**Array&lt;TimetableGenerateFacultyScheduleRequestPlansInner&gt;**](TimetableGenerateFacultyScheduleRequestPlansInner.md) |  | [default to undefined]

## Example

```typescript
import { TimetableGenerateFacultyScheduleRequest } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableGenerateFacultyScheduleRequest = {
    academicYear,
    solverTimeLimitMs,
    includeSaturday,
    plans,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
