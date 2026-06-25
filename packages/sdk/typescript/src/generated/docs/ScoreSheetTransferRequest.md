# ScoreSheetTransferRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**sourceSheetId** | **number** |  | [default to undefined]
**targetSheetId** | **number** |  | [default to undefined]
**columnMapping** | [**Array&lt;ScoreSheetTransferRequestColumnMappingInner&gt;**](ScoreSheetTransferRequestColumnMappingInner.md) |  | [default to undefined]
**studentIds** | **Array&lt;number&gt;** |  | [optional] [default to undefined]

## Example

```typescript
import { ScoreSheetTransferRequest } from '@tapizlabs/sdk-generated-ts';

const instance: ScoreSheetTransferRequest = {
    sourceSheetId,
    targetSheetId,
    columnMapping,
    studentIds,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
