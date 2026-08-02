
# LicenseAdminList200ResponseInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **key** | **kotlin.String** |  |  |
| **plan** | [**inline**](#Plan) |  |  |
| **status** | [**inline**](#Status) |  |  |
| **maxSubjects** | **kotlin.Int** |  |  |
| **maxStorageBytes** | **kotlin.Long** |  |  |
| **boundType** | [**inline**](#BoundType) |  |  |
| **boundId** | **kotlin.Int** |  |  |
| **boundName** | **kotlin.String** |  |  |
| **issuedToEmail** | **kotlin.String** |  |  |
| **notes** | **kotlin.String** |  |  |
| **discountNote** | **kotlin.String** |  |  |
| **isTrial** | **kotlin.Boolean** |  |  |
| **trialDays** | **kotlin.Int** |  |  |
| **issuedBy** | **kotlin.Int** |  |  |
| **issuedAt** | **kotlin.String** |  |  |
| **activatedAt** | **kotlin.String** |  |  |
| **expiresAt** | **kotlin.String** |  |  |
| **revokedAt** | **kotlin.String** |  |  |
| **revokedReason** | **kotlin.String** |  |  |
| **supersedesLicenseId** | **kotlin.Int** |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **updatedAt** | **kotlin.String** |  |  |


<a id="Plan"></a>
## Enum: plan
| Name | Value |
| ---- | ----- |
| plan | starter, pro, institution |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | unused, active, revoked, expired, deactivated |


<a id="BoundType"></a>
## Enum: boundType
| Name | Value |
| ---- | ----- |
| boundType | faculty, university |



