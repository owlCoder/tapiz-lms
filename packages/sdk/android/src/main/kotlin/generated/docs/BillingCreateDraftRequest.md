
# BillingCreateDraftRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **boundType** | [**inline**](#BoundType) |  |  |
| **boundId** | **kotlin.Int** |  |  |
| **plan** | [**inline**](#Plan) |  |  |
| **lines** | [**kotlin.collections.List&lt;BillingCreateDraftRequestLinesInner&gt;**](BillingCreateDraftRequestLinesInner.md) |  |  |
| **durationDays** | **kotlin.Int** |  |  [optional] |
| **licenseId** | **kotlin.Int** |  |  [optional] |
| **buyerName** | **kotlin.String** |  |  [optional] |
| **buyerLegalName** | **kotlin.String** |  |  [optional] |
| **buyerAddress** | **kotlin.String** |  |  [optional] |
| **buyerCity** | **kotlin.String** |  |  [optional] |
| **buyerCountry** | **kotlin.String** |  |  [optional] |
| **buyerPib** | **kotlin.String** |  |  [optional] |
| **buyerVatId** | **kotlin.String** |  |  [optional] |
| **buyerRegistrationNo** | **kotlin.String** |  |  [optional] |
| **buyerEmail** | **kotlin.String** |  |  [optional] |
| **dueDays** | **kotlin.Int** |  |  [optional] |
| **supplyDate** | [**java.time.LocalDate**](java.time.LocalDate.md) |  |  [optional] |
| **notes** | **kotlin.String** |  |  [optional] |
| **prefillFromUsage** | **kotlin.Boolean** |  |  [optional] |


<a id="BoundType"></a>
## Enum: boundType
| Name | Value |
| ---- | ----- |
| boundType | faculty, university |


<a id="Plan"></a>
## Enum: plan
| Name | Value |
| ---- | ----- |
| plan | starter, pro, institution |



