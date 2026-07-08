# MailboxCreateAccountRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**imapHost** | **string** |  | [default to undefined]
**imapPort** | **number** |  | [default to undefined]
**imapSecurity** | **string** |  | [default to undefined]
**smtpHost** | **string** |  | [default to undefined]
**smtpPort** | **number** |  | [default to undefined]
**smtpSecurity** | **string** |  | [default to undefined]
**username** | **string** |  | [default to undefined]
**imapPassword** | **string** |  | [default to undefined]
**smtpPassword** | **string** |  | [optional] [default to undefined]
**email** | **string** |  | [default to undefined]
**displayName** | **string** |  | [optional] [default to undefined]

## Example

```typescript
import { MailboxCreateAccountRequest } from '@tapizlabs/sdk-generated-ts';

const instance: MailboxCreateAccountRequest = {
    imapHost,
    imapPort,
    imapSecurity,
    smtpHost,
    smtpPort,
    smtpSecurity,
    username,
    imapPassword,
    smtpPassword,
    email,
    displayName,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
