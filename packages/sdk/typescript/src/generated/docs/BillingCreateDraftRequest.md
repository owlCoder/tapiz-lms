# BillingCreateDraftRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**boundType** | **string** |  | [default to undefined]
**boundId** | **number** |  | [default to undefined]
**plan** | **string** |  | [default to undefined]
**durationDays** | **number** |  | [optional] [default to undefined]
**licenseId** | **number** |  | [optional] [default to undefined]
**buyerName** | **string** |  | [optional] [default to undefined]
**buyerLegalName** | **string** |  | [optional] [default to undefined]
**buyerAddress** | **string** |  | [optional] [default to undefined]
**buyerCity** | **string** |  | [optional] [default to undefined]
**buyerCountry** | **string** |  | [optional] [default to undefined]
**buyerPib** | **string** |  | [optional] [default to undefined]
**buyerVatId** | **string** |  | [optional] [default to undefined]
**buyerRegistrationNo** | **string** |  | [optional] [default to undefined]
**buyerEmail** | **string** |  | [optional] [default to undefined]
**lines** | [**Array&lt;BillingCreateDraftRequestLinesInner&gt;**](BillingCreateDraftRequestLinesInner.md) |  | [default to undefined]
**dueDays** | **number** |  | [optional] [default to undefined]
**supplyDate** | **string** |  | [optional] [default to undefined]
**notes** | **string** |  | [optional] [default to undefined]
**prefillFromUsage** | **boolean** |  | [optional] [default to undefined]

## Example

```typescript
import { BillingCreateDraftRequest } from '@tapizlabs/sdk-generated-ts';

const instance: BillingCreateDraftRequest = {
    boundType,
    boundId,
    plan,
    durationDays,
    licenseId,
    buyerName,
    buyerLegalName,
    buyerAddress,
    buyerCity,
    buyerCountry,
    buyerPib,
    buyerVatId,
    buyerRegistrationNo,
    buyerEmail,
    lines,
    dueDays,
    supplyDate,
    notes,
    prefillFromUsage,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
