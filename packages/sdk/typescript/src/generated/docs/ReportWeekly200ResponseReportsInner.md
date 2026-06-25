# ReportWeekly200ResponseReportsInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | **number** |  | [default to undefined]
**subjectName** | **string** |  | [default to undefined]
**subjectCode** | **string** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**absenceThreshold** | **number** |  | [default to undefined]
**totalSessions** | **number** |  | [default to undefined]
**enrolledCount** | **number** |  | [default to undefined]
**avgAttendancePct** | **number** |  | [default to undefined]
**studentsAtRisk** | [**Array&lt;ReportWeekly200ResponseReportsInnerStudentsAtRiskInner&gt;**](ReportWeekly200ResponseReportsInnerStudentsAtRiskInner.md) |  | [default to undefined]
**sessionAttendance** | [**Array&lt;ReportWeekly200ResponseReportsInnerSessionAttendanceInner&gt;**](ReportWeekly200ResponseReportsInnerSessionAttendanceInner.md) |  | [default to undefined]
**lowestSessions** | [**Array&lt;ReportWeekly200ResponseReportsInnerLowestSessionsInner&gt;**](ReportWeekly200ResponseReportsInnerLowestSessionsInner.md) |  | [default to undefined]
**periodStart** | **string** |  | [default to undefined]
**periodEnd** | **string** |  | [default to undefined]

## Example

```typescript
import { ReportWeekly200ResponseReportsInner } from '@tapizlabs/sdk-generated-ts';

const instance: ReportWeekly200ResponseReportsInner = {
    subjectId,
    subjectName,
    subjectCode,
    academicYear,
    absenceThreshold,
    totalSessions,
    enrolledCount,
    avgAttendancePct,
    studentsAtRisk,
    sessionAttendance,
    lowestSessions,
    periodStart,
    periodEnd,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
