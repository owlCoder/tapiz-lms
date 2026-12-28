# StorageAdminUsage200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**period** | **string** |  | [default to undefined]
**storage** | [**StorageAdminUsage200ResponseStorage**](StorageAdminUsage200ResponseStorage.md) |  | [default to undefined]
**classAOps** | [**StorageAdminUsage200ResponseStorage**](StorageAdminUsage200ResponseStorage.md) |  | [default to undefined]
**classBOps** | [**StorageAdminUsage200ResponseStorage**](StorageAdminUsage200ResponseStorage.md) |  | [default to undefined]
**softThresholdPct** | **number** |  | [default to undefined]
**maximums** | [**StorageAdminUsage200ResponseMaximums**](StorageAdminUsage200ResponseMaximums.md) |  | [default to undefined]
**account** | [**StorageAdminUsage200ResponseAccount**](StorageAdminUsage200ResponseAccount.md) |  | [default to undefined]
**breakdown** | [**Array&lt;StorageAdminUsage200ResponseBreakdownInner&gt;**](StorageAdminUsage200ResponseBreakdownInner.md) |  | [default to undefined]

## Example

```typescript
import { StorageAdminUsage200Response } from '@stative/sdk-generated-ts';

const instance: StorageAdminUsage200Response = {
    period,
    storage,
    classAOps,
    classBOps,
    softThresholdPct,
    maximums,
    account,
    breakdown,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
