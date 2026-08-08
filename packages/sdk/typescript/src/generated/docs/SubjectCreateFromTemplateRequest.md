# SubjectCreateFromTemplateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**name** | **string** |  | [default to undefined]
**code** | **string** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**absenceThreshold** | **number** |  | [optional] [default to undefined]
**sessionTypeLimits** | **{ [key: string]: number; }** |  | [optional] [default to undefined]
**weeklyHours** | **{ [key: string]: number; }** |  | [optional] [default to undefined]
**minAttendancePct** | **number** |  | [optional] [default to undefined]
**qrRotateIntervalSec** | **number** |  | [optional] [default to undefined]
**smer** | **string** |  | [optional] [default to undefined]
**allowSelfEnrollment** | **boolean** |  | [optional] [default to undefined]
**studyProgramId** | **number** |  | [optional] [default to undefined]
**templateSubjectId** | **number** |  | [default to undefined]
**copyAssistantIds** | **Array&lt;number&gt;** |  | [default to undefined]
**copyMaterials** | **boolean** |  | [default to false]
**copySyllabus** | **boolean** |  | [optional] [default to undefined]
**copyScoreSheet** | **boolean** |  | [optional] [default to undefined]
**copyQuizzes** | **boolean** |  | [optional] [default to undefined]
**copyForms** | **boolean** |  | [optional] [default to undefined]
**copyPostTemplates** | **boolean** |  | [optional] [default to undefined]
**shiftDeadlines** | **boolean** |  | [optional] [default to undefined]

## Example

```typescript
import { SubjectCreateFromTemplateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: SubjectCreateFromTemplateRequest = {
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
    templateSubjectId,
    copyAssistantIds,
    copyMaterials,
    copySyllabus,
    copyScoreSheet,
    copyQuizzes,
    copyForms,
    copyPostTemplates,
    shiftDeadlines,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
