# TimetableGenerateVersionRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**studyProgramId** | **number** |  | [default to undefined]
**semester** | **number** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**label** | **string** |  | [default to '']
**requirements** | [**Array&lt;TimetableGenerateVersionRequestRequirementsInner&gt;**](TimetableGenerateVersionRequestRequirementsInner.md) |  | [default to undefined]

## Example

```typescript
import { TimetableGenerateVersionRequest } from '@tapizlabs/sdk-generated-ts';

const instance: TimetableGenerateVersionRequest = {
    studyProgramId,
    semester,
    academicYear,
    label,
    requirements,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
