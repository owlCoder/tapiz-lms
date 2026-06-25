# KnowledgeQuizCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [default to undefined]
**questionIds** | **Array&lt;number&gt;** |  | [default to undefined]
**opensAt** | **string** |  | [default to undefined]
**closesAt** | **string** |  | [default to undefined]
**durationMinutes** | **number** |  | [optional] [default to undefined]
**maxAttempts** | **number** |  | [optional] [default to undefined]
**shuffleQuestions** | **boolean** |  | [optional] [default to undefined]
**shuffleOptions** | **boolean** |  | [optional] [default to undefined]
**showResultsAfter** | **string** |  | [optional] [default to undefined]
**showDetailedResults** | **boolean** |  | [optional] [default to undefined]
**scoreColumnId** | **number** |  | [optional] [default to undefined]
**penaltyPercent** | **number** |  | [optional] [default to undefined]
**drawCount** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { KnowledgeQuizCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: KnowledgeQuizCreateRequest = {
    title,
    questionIds,
    opensAt,
    closesAt,
    durationMinutes,
    maxAttempts,
    shuffleQuestions,
    shuffleOptions,
    showResultsAfter,
    showDetailedResults,
    scoreColumnId,
    penaltyPercent,
    drawCount,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
