# ExamPaperPackageCreate201Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**subjectId** | **number** |  | [default to undefined]
**examTermId** | **number** |  | [default to undefined]
**title** | **string** |  | [default to undefined]
**status** | **string** |  | [default to undefined]
**version** | **number** |  | [default to undefined]
**variantCount** | **number** |  | [default to undefined]
**questionCount** | **number** |  | [default to undefined]
**totalPoints** | **number** |  | [default to undefined]
**createdBy** | **number** |  | [default to undefined]
**createdAt** | **string** |  | [default to undefined]
**finalizedAt** | **string** |  | [default to undefined]
**seed** | **string** |  | [default to undefined]
**snapshotHash** | **string** |  | [default to undefined]
**questions** | [**Array&lt;ExamPaperPackageCreate201ResponseQuestionsInner&gt;**](ExamPaperPackageCreate201ResponseQuestionsInner.md) |  | [default to undefined]
**variants** | [**Array&lt;ExamPaperPackageCreate201ResponseVariantsInner&gt;**](ExamPaperPackageCreate201ResponseVariantsInner.md) |  | [default to undefined]
**exportMetadata** | [**ExamPaperPackageCreate201ResponseExportMetadata**](ExamPaperPackageCreate201ResponseExportMetadata.md) |  | [default to undefined]
**blueprint** | [**ExamPaperPackageCreate201ResponseBlueprint**](ExamPaperPackageCreate201ResponseBlueprint.md) |  | [default to undefined]

## Example

```typescript
import { ExamPaperPackageCreate201Response } from '@tapizlabs/sdk-generated-ts';

const instance: ExamPaperPackageCreate201Response = {
    id,
    subjectId,
    examTermId,
    title,
    status,
    version,
    variantCount,
    questionCount,
    totalPoints,
    createdBy,
    createdAt,
    finalizedAt,
    seed,
    snapshotHash,
    questions,
    variants,
    exportMetadata,
    blueprint,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
