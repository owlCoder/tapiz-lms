# SubjectUpdateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**name** | **string** |  | [optional] [default to undefined]
**code** | **string** |  | [optional] [default to undefined]
**academicYear** | **string** |  | [optional] [default to undefined]
**absenceThreshold** | **number** |  | [optional] [default to undefined]
**sessionTypeLimits** | **{ [key: string]: number; }** |  | [optional] [default to undefined]
**weeklyHours** | **{ [key: string]: number; }** |  | [optional] [default to undefined]
**minAttendancePct** | **number** |  | [optional] [default to undefined]
**qrRotateIntervalSec** | **number** |  | [optional] [default to undefined]
**smer** | **string** |  | [optional] [default to undefined]
**allowSelfEnrollment** | **boolean** |  | [optional] [default to undefined]
**studyProgramId** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { SubjectUpdateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: SubjectUpdateRequest = {
    name,
    code,
    academicYear,
    absenceThreshold,
    sessionTypeLimits,
    weeklyHours,
    minAttendancePct,
    qrRotateIntervalSec,
    smer,
    allowSelfEnrollment,
    studyProgramId,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
