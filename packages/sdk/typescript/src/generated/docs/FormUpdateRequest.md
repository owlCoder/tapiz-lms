# FormUpdateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [optional] [default to undefined]
**description** | **string** |  | [optional] [default to undefined]
**questions** | [**Array&lt;FormCreateRequestQuestionsInner&gt;**](FormCreateRequestQuestionsInner.md) |  | [optional] [default to undefined]
**isActive** | **boolean** |  | [optional] [default to undefined]
**isResultsPublic** | **boolean** |  | [optional] [default to undefined]
**openAt** | **string** |  | [optional] [default to undefined]
**closeAt** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { FormUpdateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: FormUpdateRequest = {
    title,
    description,
    questions,
    isActive,
    isResultsPublic,
    openAt,
    closeAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
