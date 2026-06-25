# SessionGenerateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | [**AuthResetStudentPasswordRequestStudentId**](AuthResetStudentPasswordRequestStudentId.md) |  | [default to undefined]
**sessionNumber** | [**SessionGenerateRequestSessionNumber**](SessionGenerateRequestSessionNumber.md) |  | [optional] [default to undefined]
**sessionType** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { SessionGenerateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: SessionGenerateRequest = {
    subjectId,
    sessionNumber,
    sessionType,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
