# StorageAdminSetLimitsRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**storageBytesLimit** | **number** |  | [optional] [default to undefined]
**classAOpsLimit** | **number** |  | [optional] [default to undefined]
**classBOpsLimit** | **number** |  | [optional] [default to undefined]
**softThresholdPct** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { StorageAdminSetLimitsRequest } from '@stative/sdk-generated-ts';

const instance: StorageAdminSetLimitsRequest = {
    storageBytesLimit,
    classAOpsLimit,
    classBOpsLimit,
    softThresholdPct,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
