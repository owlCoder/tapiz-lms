# MailboxSendRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**accountId** | **number** |  | [default to undefined]
**to** | **Array&lt;string&gt;** |  | [default to undefined]
**cc** | **Array&lt;string&gt;** |  | [optional] [default to undefined]
**bcc** | **Array&lt;string&gt;** |  | [optional] [default to undefined]
**subject** | **string** |  | [default to undefined]
**html** | **string** |  | [optional] [default to undefined]
**text** | **string** |  | [optional] [default to undefined]
**inReplyTo** | **string** |  | [optional] [default to undefined]
**references** | **Array&lt;string&gt;** |  | [optional] [default to undefined]
**attachments** | [**Array&lt;MailboxSendRequestAttachmentsInner&gt;**](MailboxSendRequestAttachmentsInner.md) |  | [optional] [default to undefined]

## Example

```typescript
import { MailboxSendRequest } from '@tapizlabs/sdk-generated-ts';

const instance: MailboxSendRequest = {
    accountId,
    to,
    cc,
    bcc,
    subject,
    html,
    text,
    inReplyTo,
    references,
    attachments,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
