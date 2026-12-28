# StorageAdminSetQuotaRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**scope** | **string** |  | [default to undefined]
**limitBytes** | **number** |  | [default to undefined]
**softThresholdPct** | **number** |  | [default to 80]

## Example

```typescript
import { StorageAdminSetQuotaRequest } from '@stative/sdk-generated-ts';

const instance: StorageAdminSetQuotaRequest = {
    scope,
    limitBytes,
    softThresholdPct,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
