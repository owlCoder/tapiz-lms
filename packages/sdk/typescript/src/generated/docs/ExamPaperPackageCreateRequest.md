# ExamPaperPackageCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [default to undefined]
**examTermId** | **number** |  | [optional] [default to undefined]
**bankId** | **number** |  | [default to undefined]
**variantCount** | **number** |  | [default to undefined]
**seed** | **string** |  | [optional] [default to undefined]
**questions** | [**Array&lt;ExamPaperPackageCreateRequestQuestionsInner&gt;**](ExamPaperPackageCreateRequestQuestionsInner.md) |  | [default to undefined]

## Example

```typescript
import { ExamPaperPackageCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: ExamPaperPackageCreateRequest = {
    title,
    examTermId,
    bankId,
    variantCount,
    seed,
    questions,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
