
# LicenseCurrent200Response

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **plan** | [**inline**](#Plan) |  |  |
| **licenseId** | **kotlin.Int** |  |  |
| **licenseActive** | **kotlin.Boolean** |  |  |
| **licenseExpiresAt** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **isTrial** | **kotlin.Boolean** |  |  |
| **graceUntil** | **kotlin.String** |  |  |
| **earlyRenewalEligible** | **kotlin.Boolean** |  |  |
| **earlyRenewalDiscountPercent** | **kotlin.Int** |  |  |
| **activationId** | **kotlin.Int** |  |  [optional] |
| **licenseKey** | **kotlin.String** |  |  [optional] |


<a id="Plan"></a>
## Enum: plan
| Name | Value |
| ---- | ----- |
| plan | starter, pro, institution |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | unused, active, revoked, expired, deactivated, none |



