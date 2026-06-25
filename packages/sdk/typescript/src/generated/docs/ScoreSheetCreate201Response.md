# ScoreSheetCreate201Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**name** | **string** |  | [default to undefined]
**academicYear** | **string** |  | [default to undefined]
**isActive** | **boolean** |  | [default to undefined]
**isLocked** | **boolean** |  | [default to undefined]
**createdAt** | **string** |  | [default to undefined]
**updatedAt** | **string** |  | [default to undefined]
**subject** | **{ [key: string]: any; }** |  | [default to undefined]
**columns** | [**Array&lt;ScoreSheetList200ResponseInnerColumnsInner&gt;**](ScoreSheetList200ResponseInnerColumnsInner.md) |  | [default to undefined]
**rows** | [**Array&lt;ScoreSheetCreate201ResponseRowsInner&gt;**](ScoreSheetCreate201ResponseRowsInner.md) |  | [default to undefined]

## Example

```typescript
import { ScoreSheetCreate201Response } from '@tapizlabs/sdk-generated-ts';

const instance: ScoreSheetCreate201Response = {
    id,
    name,
    academicYear,
    isActive,
    isLocked,
    createdAt,
    updatedAt,
    subject,
    columns,
    rows,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
