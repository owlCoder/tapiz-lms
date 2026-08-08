# NotificationList200ResponseDataInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**subject** | [**NotificationList200ResponseDataInnerSubject**](NotificationList200ResponseDataInnerSubject.md) |  | [optional] [default to undefined]
**assistantId** | **number** |  | [optional] [default to undefined]
**type** | **string** |  | [default to undefined]
**category** | **string** |  | [default to undefined]
**message** | **string** |  | [default to undefined]
**isRead** | **boolean** |  | [default to undefined]
**targetStudentId** | **number** |  | [optional] [default to undefined]
**target** | [**NotificationList200ResponseDataInnerTarget**](NotificationList200ResponseDataInnerTarget.md) |  | [optional] [default to undefined]
**createdAt** | **string** |  | [default to undefined]

## Example

```typescript
import { NotificationList200ResponseDataInner } from '@tapizlabs/sdk-generated-ts';

const instance: NotificationList200ResponseDataInner = {
    id,
    subject,
    assistantId,
    type,
    category,
    message,
    isRead,
    targetStudentId,
    target,
    createdAt,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
