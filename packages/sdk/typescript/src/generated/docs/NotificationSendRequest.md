# NotificationSendRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**subjectId** | **number** |  | [default to undefined]
**message** | **string** |  | [default to undefined]
**targetStudentId** | **number** |  | [optional] [default to undefined]
**category** | **string** |  | [default to CategoryEnum_GENERAL]
**target** | [**NotificationSendRequestTarget**](NotificationSendRequestTarget.md) |  | [optional] [default to undefined]

## Example

```typescript
import { NotificationSendRequest } from '@tapizlabs/sdk-generated-ts';

const instance: NotificationSendRequest = {
    subjectId,
    message,
    targetStudentId,
    category,
    target,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
