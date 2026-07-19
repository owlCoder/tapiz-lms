# PostCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**title** | **string** |  | [default to undefined]
**content** | **string** |  | [default to undefined]
**isPublished** | **boolean** |  | [optional] [default to undefined]
**publishAt** | **string** |  | [optional] [default to undefined]
**expiresAt** | **string** |  | [optional] [default to undefined]
**lockAfter** | **string** |  | [optional] [default to undefined]
**notifyOnPublish** | **boolean** |  | [optional] [default to undefined]
**publishToAllGroups** | **boolean** |  | [optional] [default to undefined]
**pollOptions** | [**Array&lt;PostCreateRequestPollOptionsInner&gt;**](PostCreateRequestPollOptionsInner.md) |  | [optional] [default to undefined]
**pollClosesAt** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { PostCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: PostCreateRequest = {
    title,
    content,
    isPublished,
    publishAt,
    expiresAt,
    lockAfter,
    notifyOnPublish,
    publishToAllGroups,
    pollOptions,
    pollClosesAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
