# SubjectGetAll200ResponseInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**name** | **string** |  | [default to undefined]
**code** | **string** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**sortOrder** | **number** |  | [default to undefined]
**absenceThreshold** | **number** |  | [default to undefined]
**sessionTypeLimits** | **{ [key: string]: number; }** |  | [default to undefined]
**weeklyHours** | **{ [key: string]: number; }** |  | [default to undefined]
**studyProgramId** | **number** |  | [default to undefined]
**minAttendancePct** | **number** |  | [default to undefined]
**qrRotateIntervalSec** | **number** |  | [default to undefined]
**isActive** | **boolean** |  | [default to undefined]
**allowSelfEnrollment** | **boolean** |  | [default to undefined]
**enrollCode** | **string** |  | [optional] [default to undefined]
**smer** | **string** |  | [default to undefined]
**createdAt** | **string** |  | [default to undefined]
**assistant** | [**SubjectGetAll200ResponseInnerAssistant**](SubjectGetAll200ResponseInnerAssistant.md) |  | [optional] [default to undefined]

## Example

```typescript
import { SubjectGetAll200ResponseInner } from '@tapizlabs/sdk-generated-ts';

const instance: SubjectGetAll200ResponseInner = {
    id,
    name,
    code,
    academicYear,
    sortOrder,
    absenceThreshold,
    sessionTypeLimits,
    weeklyHours,
    studyProgramId,
    minAttendancePct,
    qrRotateIntervalSec,
    isActive,
    allowSelfEnrollment,
    enrollCode,
    smer,
    createdAt,
    assistant,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
