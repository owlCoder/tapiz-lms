# TimetableGenerateFacultyScheduleRequestPlansInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**studyProgramId** | **number** |  | [default to undefined]
**semester** | **number** |  | [default to undefined]
**label** | **string** |  | [default to '']
**preferredRoomIds** | **Array&lt;number&gt;** |  | [default to undefined]
**requirements** | [**Array&lt;TimetableGenerateVersionRequestRequirementsInner&gt;**](TimetableGenerateVersionRequestRequirementsInner.md) |  | [default to undefined]
**workloads** | [**Array&lt;TimetableGenerateVersionRequestWorkloadsInner&gt;**](TimetableGenerateVersionRequestWorkloadsInner.md) |  | [default to undefined]

## Example

```typescript
import { TimetableGenerateFacultyScheduleRequestPlansInner } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableGenerateFacultyScheduleRequestPlansInner = {
    studyProgramId,
    semester,
    label,
    preferredRoomIds,
    requirements,
    workloads,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
