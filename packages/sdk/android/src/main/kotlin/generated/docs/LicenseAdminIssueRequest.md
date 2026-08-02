
# LicenseAdminIssueRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **plan** | [**inline**](#Plan) |  |  |
| **durationDays** | **kotlin.Int** |  |  [optional] |
| **expiresAt** | [**java.time.OffsetDateTime**](java.time.OffsetDateTime.md) |  |  [optional] |
| **maxSubjects** | **kotlin.Int** |  |  [optional] |
| **maxStorageBytes** | **kotlin.Long** |  |  [optional] |
| **issuedToEmail** | **kotlin.String** |  |  [optional] |
| **notes** | **kotlin.String** |  |  [optional] |
| **discountNote** | **kotlin.String** |  |  [optional] |
| **isTrial** | **kotlin.Boolean** |  |  [optional] |
| **trialDays** | **kotlin.Int** |  |  [optional] |
| **supersedesLicenseId** | **kotlin.Int** |  |  [optional] |
| **sendEmail** | **kotlin.Boolean** |  |  [optional] |


<a id="Plan"></a>
## Enum: plan
| Name | Value |
| ---- | ----- |
| plan | starter, pro, institution |



