# ScoreSheetGet200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**name** | **string** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**isLocked** | **boolean** |  | [optional] [default to undefined]
**subject** | [**ScoreSheetGet200ResponseSubject**](ScoreSheetGet200ResponseSubject.md) |  | [default to undefined]
**columns** | [**Array&lt;ScoreSheetStudentSheet200ResponseColumnsInner&gt;**](ScoreSheetStudentSheet200ResponseColumnsInner.md) |  | [default to undefined]
**rows** | [**Array&lt;ScoreSheetGet200ResponseRowsInner&gt;**](ScoreSheetGet200ResponseRowsInner.md) |  | [default to undefined]

## Example

```typescript
import { ScoreSheetGet200Response } from '@tapizlabs/sdk-generated-ts';

const instance: ScoreSheetGet200Response = {
    id,
    name,
    academicYear,
    isLocked,
    subject,
    columns,
    rows,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
