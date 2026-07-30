# KnowledgeQuizUpdateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [optional] [default to undefined]
**questionIds** | **Array&lt;number&gt;** |  | [optional] [default to undefined]
**opensAt** | **string** |  | [optional] [default to undefined]
**closesAt** | **string** |  | [optional] [default to undefined]
**durationMinutes** | **number** |  | [optional] [default to undefined]
**maxAttempts** | **number** |  | [optional] [default to undefined]
**shuffleQuestions** | **boolean** |  | [optional] [default to undefined]
**shuffleOptions** | **boolean** |  | [optional] [default to undefined]
**showResultsAfter** | **string** |  | [optional] [default to undefined]
**showDetailedResults** | **boolean** |  | [optional] [default to undefined]
**scoreColumnId** | **number** |  | [optional] [default to undefined]
**penaltyPercent** | **number** |  | [optional] [default to undefined]
**drawCount** | **number** |  | [optional] [default to undefined]
**drawMode** | **string** |  | [optional] [default to undefined]
**drawBankId** | **number** |  | [optional] [default to undefined]
**drawTagIds** | **Array&lt;number&gt;** |  | [optional] [default to undefined]
**isPractice** | **boolean** |  | [optional] [default to undefined]
**lockdownMode** | **boolean** |  | [optional] [default to undefined]

## Example

```typescript
import { KnowledgeQuizUpdateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: KnowledgeQuizUpdateRequest = {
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
    drawMode,
    drawBankId,
    drawTagIds,
    isPractice,
    lockdownMode,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
