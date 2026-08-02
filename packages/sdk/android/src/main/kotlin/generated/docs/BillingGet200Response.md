
# BillingGet200Response

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **number** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **licenseId** | **kotlin.Int** |  |  |
| **boundType** | [**inline**](#BoundType) |  |  |
| **boundId** | **kotlin.Int** |  |  |
| **plan** | **kotlin.String** |  |  |
| **durationDays** | **kotlin.Int** |  |  |
| **buyerName** | **kotlin.String** |  |  |
| **buyerLegalName** | **kotlin.String** |  |  |
| **buyerAddress** | **kotlin.String** |  |  |
| **buyerCity** | **kotlin.String** |  |  |
| **buyerCountry** | **kotlin.String** |  |  |
| **buyerPib** | **kotlin.String** |  |  |
| **buyerVatId** | **kotlin.String** |  |  |
| **buyerRegistrationNo** | **kotlin.String** |  |  |
| **buyerEmail** | **kotlin.String** |  |  |
| **sellerSnapshot** | [**BillingList200ResponseInnerSellerSnapshot**](BillingList200ResponseInnerSellerSnapshot.md) |  |  |
| **currency** | **kotlin.String** |  |  |
| **subtotalMinor** | **kotlin.Long** |  |  |
| **vatRateBps** | **kotlin.Int** |  |  |
| **vatMinor** | **kotlin.Long** |  |  |
| **totalMinor** | **kotlin.Long** |  |  |
| **issueDate** | **kotlin.String** |  |  |
| **supplyDate** | **kotlin.String** |  |  |
| **dueDate** | **kotlin.String** |  |  |
| **pdfStorageKey** | **kotlin.String** |  |  |
| **paidAt** | **kotlin.String** |  |  |
| **paymentRef** | **kotlin.String** |  |  |
| **voidReason** | **kotlin.String** |  |  |
| **voidedAt** | **kotlin.String** |  |  |
| **creditNoteOfId** | **kotlin.Int** |  |  |
| **notes** | **kotlin.String** |  |  |
| **issuedBy** | **kotlin.Int** |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **updatedAt** | **kotlin.String** |  |  |
| **lines** | [**kotlin.collections.List&lt;BillingGet200ResponseLinesInner&gt;**](BillingGet200ResponseLinesInner.md) |  |  |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | draft, issued, paid, void |


<a id="BoundType"></a>
## Enum: boundType
| Name | Value |
| ---- | ----- |
| boundType | faculty, university |



