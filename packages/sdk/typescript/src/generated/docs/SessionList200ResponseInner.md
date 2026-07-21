# SessionList200ResponseInner


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **number** |  | [default to undefined]
**sessionNumber** | **number** |  | [default to undefined]
**qrToken** | **string** |  | [default to undefined]
**qrExpiresAt** | **string** |  | [default to undefined]
**isActive** | **boolean** |  | [default to undefined]
**sessionType** | **string** |  | [default to undefined]
**createdAt** | **string** |  | [default to undefined]
**subject** | [**NotificationList200ResponseDataInnerSubject**](NotificationList200ResponseDataInnerSubject.md) |  | [default to undefined]
**assistant** | [**SessionStudent200ResponseInnerAssistant**](SessionStudent200ResponseInnerAssistant.md) |  | [default to undefined]

## Example

```typescript
import { SessionList200ResponseInner } from '@tapizlabs/sdk-generated-ts';

const instance: SessionList200ResponseInner = {
    id,
    sessionNumber,
    qrToken,
    qrExpiresAt,
    isActive,
    sessionType,
    createdAt,
    subject,
    assistant,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
