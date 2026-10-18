
# AuthLogin200Response

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **token** | **kotlin.String** |  |  |
| **role** | **kotlin.String** |  |  |
| **email** | **kotlin.String** |  |  |
| **twoFactorRequired** | **kotlin.Boolean** |  |  |
| **challengeToken** | **kotlin.String** |  |  |
| **twoFactorMethod** | [**inline**](#TwoFactorMethod) |  |  |
| **requiresTotpSetup** | **kotlin.Boolean** |  |  |
| **tempToken** | **kotlin.String** |  |  |
| **refreshToken** | **kotlin.String** |  |  [optional] |
| **firstName** | **kotlin.String** |  |  [optional] |
| **lastName** | **kotlin.String** |  |  [optional] |
| **createdAt** | **kotlin.String** |  |  [optional] |
| **facultyLogoUrl** | **kotlin.String** |  |  [optional] |


<a id="TwoFactorMethod"></a>
## Enum: twoFactorMethod
| Name | Value |
| ---- | ----- |
| twoFactorMethod | email, totp |



