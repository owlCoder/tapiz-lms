
# AdminInstitutionUpdateUniversityRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **name** | **kotlin.String** |  |  [optional] |
| **shortName** | **kotlin.String** |  |  [optional] |
| **city** | **kotlin.String** |  |  [optional] |
| **country** | **kotlin.String** |  |  [optional] |
| **contactEmail** | **kotlin.String** |  |  [optional] |
| **website** | [**java.net.URI**](java.net.URI.md) |  |  [optional] |
| **plan** | [**inline**](#Plan) |  |  [optional] |
| **isActive** | **kotlin.Boolean** |  |  [optional] |
| **notificationRetentionMonths** | **kotlin.Int** |  |  [optional] |
| **activityLogRetentionMonths** | **kotlin.Int** |  |  [optional] |
| **auditLogRetentionMonths** | **kotlin.Int** |  |  [optional] |
| **officeHoursRetentionMonths** | **kotlin.Int** |  |  [optional] |
| **quizAttemptPayloadRetentionMonths** | **kotlin.Int** |  |  [optional] |


<a id="Plan"></a>
## Enum: plan
| Name | Value |
| ---- | ----- |
| plan | starter, pro, institution |



