# FormCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [default to undefined]
**description** | **string** |  | [optional] [default to undefined]
**subjectId** | **number** |  | [optional] [default to undefined]
**questions** | [**Array&lt;FormCreateRequestQuestionsInner&gt;**](FormCreateRequestQuestionsInner.md) |  | [optional] [default to undefined]
**openAt** | **string** |  | [optional] [default to undefined]
**closeAt** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { FormCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: FormCreateRequest = {
    title,
    description,
    subjectId,
    questions,
    openAt,
    closeAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
