# AttendanceHeatmap200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | **number** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**timezone** | **string** |  | [default to undefined]
**enrolledCount** | **number** |  | [default to undefined]
**minSessions** | **number** |  | [default to undefined]
**suppressedCells** | **number** |  | [default to undefined]
**windowStart** | **string** |  | [default to undefined]
**windowEnd** | **string** |  | [default to undefined]
**cells** | [**Array&lt;AttendanceHeatmap200ResponseCellsInner&gt;**](AttendanceHeatmap200ResponseCellsInner.md) |  | [default to undefined]

## Example

```typescript
import { AttendanceHeatmap200Response } from '@tapizlabs/sdk-generated-ts';

const instance: AttendanceHeatmap200Response = {
    subjectId,
    academicYear,
    timezone,
    enrolledCount,
    minSessions,
    suppressedCells,
    windowStart,
    windowEnd,
    cells,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
