# TimetableGenerateVersionRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**studyProgramId** | **number** |  | [default to undefined]
**semester** | **number** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**label** | **string** |  | [default to '']
**preferredRoomIds** | **Array&lt;number&gt;** |  | [default to undefined]
**requirements** | [**Array&lt;TimetableGenerateVersionRequestRequirementsInner&gt;**](TimetableGenerateVersionRequestRequirementsInner.md) |  | [default to undefined]
**workloads** | [**Array&lt;TimetableGenerateVersionRequestWorkloadsInner&gt;**](TimetableGenerateVersionRequestWorkloadsInner.md) |  | [default to undefined]
**solverTimeLimitMs** | **number** |  | [optional] [default to undefined]
**includeSaturday** | **boolean** |  | [default to false]
**basedOnVersionId** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { TimetableGenerateVersionRequest } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableGenerateVersionRequest = {
    studyProgramId,
    semester,
    academicYear,
    label,
    preferredRoomIds,
    requirements,
    workloads,
    solverTimeLimitMs,
    includeSaturday,
    basedOnVersionId,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
