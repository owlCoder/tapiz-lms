# AuthLogin200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**token** | **string** |  | [default to undefined]
**refreshToken** | **string** |  | [optional] [default to undefined]
**role** | **string** |  | [default to undefined]
**firstName** | **string** |  | [optional] [default to undefined]
**lastName** | **string** |  | [optional] [default to undefined]
**email** | **string** |  | [default to undefined]
**createdAt** | **string** |  | [optional] [default to undefined]
**facultyLogoUrl** | **string** |  | [optional] [default to undefined]
**twoFactorRequired** | **boolean** |  | [default to undefined]
**challengeToken** | **string** |  | [default to undefined]
**twoFactorMethod** | **string** |  | [default to undefined]
**requiresTotpSetup** | **boolean** |  | [default to undefined]
**tempToken** | **string** |  | [default to undefined]

## Example

```typescript
import { AuthLogin200Response } from '@tapizlabs/sdk-generated-ts';

const instance: AuthLogin200Response = {
    token,
    refreshToken,
    role,
    firstName,
    lastName,
    email,
    createdAt,
    facultyLogoUrl,
    twoFactorRequired,
    challengeToken,
    twoFactorMethod,
    requiresTotpSetup,
    tempToken,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
