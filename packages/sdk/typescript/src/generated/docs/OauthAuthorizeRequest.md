# OauthAuthorizeRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**clientId** | **string** |  | [default to undefined]
**redirectUri** | **string** |  | [default to undefined]
**state** | **string** |  | [optional] [default to undefined]
**scope** | **string** |  | [optional] [default to undefined]
**codeChallenge** | **string** |  | [default to undefined]
**codeChallengeMethod** | **string** |  | [default to undefined]

## Example

```typescript
import { OauthAuthorizeRequest } from '@tapizlabs/sdk-generated-ts';

const instance: OauthAuthorizeRequest = {
    clientId,
    redirectUri,
    state,
    scope,
    codeChallenge,
    codeChallengeMethod,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
